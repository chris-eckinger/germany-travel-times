"""One WebKitGTK window whose storage lasts, as in Safari (a WebKit driven over WebDriver keeps nothing over a reload). Started by webkit_browser.py's Window with
the system's Python:  /usr/bin/python3.12 checks/site/webkit_window.py <folder for the storage> <width> <height>
Reads one JSON command per line: {"go": address}, {"reload": true}, {"run": body of a function, may await}; answers with one line. apt-get install python3-gi gir1.2-webkit2-4.1"""
import json, os, sys, threading
import gi
gi.require_version("Gtk", "3.0"); gi.require_version("WebKit2", "4.1")
from gi.repository import GLib, Gio, Gtk, WebKit2

folder, width, height = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
context = WebKit2.WebContext.new_with_website_data_manager(WebKit2.WebsiteDataManager(base_data_directory=folder + "/data", base_cache_directory=folder + "/cache"))
if os.environ.get("HTTPS_PROXY"): context.get_website_data_manager().set_network_proxy_settings(WebKit2.NetworkProxyMode.CUSTOM, WebKit2.NetworkProxySettings.new(os.environ["HTTPS_PROXY"], ["127.0.0.1", "localhost"]))
content = WebKit2.UserContentManager(); content.add_script(WebKit2.UserScript("globalThis.confirm=()=>true;globalThis.wrongs=[];addEventListener('error',e=>wrongs.push(e.message));addEventListener('unhandledrejection',e=>wrongs.push('promise: '+String(e.reason)))", WebKit2.UserContentInjectedFrames.TOP_FRAME, WebKit2.UserScriptInjectionTime.START, None, None))
view = WebKit2.WebView(web_context=context, user_content_manager=content); window = Gtk.Window(); window.set_default_size(width, height); window.add(view); window.show_all()
answer = lambda value: print(json.dumps(value), flush=True)
view.connect("web-process-terminated", lambda _, reason: answer({"crashed": str(reason)}))


def finished(_, result):
    try: value = view.call_async_javascript_function_finish(result); answer({"value": json.loads(value.to_string())})
    except Exception as error: answer({"error": str(error)[:300]})


def shot(_, result, file):
    try: view.get_snapshot_finish(result).write_to_png(file); answer({"value": file})
    except Exception as error: answer({"error": str(error)[:300]})


def obey(line):
    command = json.loads(line)
    if "go" in command: view.load_uri(command["go"]); answer({"value": None})
    elif "reload" in command: view.reload(); answer({"value": None})
    elif "shot" in command: view.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, None, shot, command["shot"])
    else: view.call_async_javascript_function("const work = async () => { " + command["run"] + " }; return JSON.stringify((await work()) ?? null);", -1, None, None, None, None, finished)


def listen():
    for line in sys.stdin: GLib.idle_add(obey, line)
    GLib.idle_add(Gtk.main_quit)


threading.Thread(target=listen, daemon=True).start(); Gtk.main()
