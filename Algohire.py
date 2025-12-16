import os
import sys
import subprocess
import time
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))
IS_WINDOWS = os.name == 'nt'

def cmd_name(base):
    if IS_WINDOWS:
        if base.lower() == 'npm':
            return 'npm.cmd'
        if base.lower() == 'node':
            return 'node.exe'
    return base

def ensure_dir(p):
    if not os.path.exists(p):
        os.makedirs(p)

def run(cmd, cwd=None):
    return subprocess.run(cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)

def module_installed(dirpath, module_name):
    return os.path.exists(os.path.join(dirpath, 'node_modules', module_name))

def ensure_npm_deps(dirpath, required_modules=None):
    required_modules = required_modules or []
    node_modules = os.path.join(dirpath, 'node_modules')
    need_install = not os.path.exists(node_modules) or any(not module_installed(dirpath, m) for m in required_modules)
    if need_install:
        print(f"Installing dependencies in {dirpath}...")
        r = run([cmd_name('npm'), 'install'], cwd=dirpath)
        print(r.stdout)

def main():
    npm_check = run([cmd_name('npm'), '-v'])
    if npm_check.returncode != 0:
        print('npm is required. Please install Node.js/npm and rerun.')
        sys.exit(1)

    server_dir = os.path.join(ROOT, 'server')
    client_dir = os.path.join(ROOT, 'client')

    ensure_dir(server_dir)
    ensure_dir(client_dir)

    ensure_npm_deps(server_dir)
    ensure_npm_deps(client_dir, required_modules=['react-router-dom'])

    print('Starting backend (port 4000)...')
    backend = subprocess.Popen([cmd_name('npm'), 'start'], cwd=server_dir)

    print('Starting frontend (port 5173)...')
    frontend = subprocess.Popen([cmd_name('npm'), 'run', 'dev'], cwd=client_dir)

    time.sleep(5)
    url = 'http://localhost:5173/'
    print(f'Open: {url}')
    try:
        webbrowser.open(url)
    except Exception:
        pass

    print('Press Ctrl+C to stop.')
    try:
        backend.wait()
        frontend.wait()
    except KeyboardInterrupt:
        pass
    finally:
        try:
            backend.terminate()
        except Exception:
            pass
        try:
            frontend.terminate()
        except Exception:
            pass

if __name__ == '__main__':
    main()
