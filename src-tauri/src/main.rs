#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde_json::{json, Value};
use std::{fs, io::Write, path::{Path, PathBuf}, sync::Mutex, time::UNIX_EPOCH};
use tauri::Manager;

static IO: Mutex<()> = Mutex::new(());
const LIMIT: usize = 16 * 1024 * 1024;
const ARCHIVES: usize = 6;
type Result<T> = std::result::Result<T,String>;

fn directory(app: &tauri::AppHandle) -> Result<PathBuf> {
    let dir = app.path().app_local_data_dir().map_err(|e|e.to_string())?.join("Saves");
    fs::create_dir_all(&dir).map_err(|e|e.to_string())?;
    Ok(dir)
}
fn check(raw:&str)->Result<()> {
    if raw.len()>LIMIT {return Err("存档超过 16 MB".into())}
    let v:Value=serde_json::from_str(raw).map_err(|e|e.to_string())?;
    if v["version"]!=2 || !v["characters"].as_array().is_some_and(|a| !a.is_empty()) {
        return Err("无法识别存档".into())
    }
    Ok(())
}
fn stamp(path:&Path)->u64{
    fs::metadata(path).and_then(|m|m.modified()).ok()
        .and_then(|t|t.duration_since(UNIX_EPOCH).ok()).map(|d|d.as_millis() as u64).unwrap_or(0)
}
fn put(path:&Path,raw:&str)->Result<()>{
    let temp=path.with_extension("new");
    let mut f=fs::File::create(&temp).map_err(|e|e.to_string())?;
    f.write_all(raw.as_bytes()).and_then(|_|f.sync_all()).map_err(|e|e.to_string())?;
    drop(f);
    fs::rename(temp,path).map_err(|e|e.to_string())
}
fn files(dir:&Path)->Vec<PathBuf>{
    (1..=ARCHIVES).map(|i|dir.join(format!("backup-{i}.json"))).collect()
}
fn store(dir:&Path,raw:&str,snapshot:bool)->Result<()>{
    check(raw)?;
    let target=dir.join("account.json");
    if snapshot {
        let slots=files(dir);
        let path=slots.iter().min_by_key(|p|stamp(p)).unwrap();
        return put(path,raw)
    }
    if target.exists(){
        let old=fs::read_to_string(&target).map_err(|e|e.to_string())?;
        if raw==old{return Ok(())}
        if check(&old).is_err(){put(&dir.join("damaged.json"),&old)?}
    }
    put(&target,raw)
}

#[tauri::command]
fn write_game(app:tauri::AppHandle,raw:String,snapshot:bool)->Result<()>{
    let _lock=IO.lock().map_err(|_|"存档繁忙")?;
    store(&directory(&app)?,&raw,snapshot)
}
#[tauri::command]
fn read_games(app:tauri::AppHandle)->Result<Value>{
    let _lock=IO.lock().map_err(|_|"存档繁忙")?;
    let dir=directory(&app)?;
    let mut entries=vec![];
    for path in std::iter::once(dir.join("account.json")).chain(files(&dir)){
        if !path.try_exists().map_err(|e|e.to_string())? {continue}
        if fs::metadata(&path).map_err(|e|e.to_string())?.len()>LIMIT as u64 {return Err("存档过大".into())}
        let bytes=fs::read(&path).map_err(|e|e.to_string())?;
        entries.push(json!({"current":path.ends_with("account.json"),"time":stamp(&path),
            "raw":String::from_utf8_lossy(&bytes)}));
    }
    Ok(json!({"path":dir,"entries":entries}))
}
#[tauri::command]
fn display(window:tauri::WebviewWindow,full:bool,width:u32)->Result<()>{
    window.set_fullscreen(full).map_err(|e|e.to_string())?;
    if !full && [960,1280,1600,1920,2560].contains(&width) {
        window.unmaximize().map_err(|e|e.to_string())?;
        window.set_size(tauri::LogicalSize::new(width,width*9/16)).map_err(|e|e.to_string())?;
        window.center().map_err(|e|e.to_string())?;
    }
    Ok(())
}
fn main(){
    tauri::Builder::default()
      .plugin(tauri_plugin_single_instance::init(|app,_,_|{
          if let Some(w)=app.get_webview_window("main"){let _=w.unminimize();let _=w.set_focus();}
      }))
      .invoke_handler(tauri::generate_handler![write_game,read_games,display])
      .run(tauri::generate_context!()).expect("Embers startup failed");
}
#[test]
fn durable_slots(){
    let dir=std::env::temp_dir().join(format!("embers-{}-{}",std::process::id(),std::time::SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_nanos()));
    fs::create_dir(&dir).unwrap();
    for n in 1..=10 {
        let raw=json!({"version":2,"characters":[{"level":n}]}).to_string();
        store(&dir,&raw,false).unwrap();
        store(&dir,&raw,true).unwrap();
        assert_eq!(fs::read_to_string(dir.join("account.json")).unwrap(),raw);
    }
    assert_eq!(fs::read_dir(&dir).unwrap().count(),ARCHIVES+1);
    assert!(store(&dir,"{}",false).is_err());
    assert!(fs::read_to_string(dir.join("account.json")).unwrap().contains("10"));
    fs::remove_dir_all(dir).unwrap();
}
