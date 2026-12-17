"""Instala Git portátil (MinGit oficial de git-for-windows) en %LOCALAPPDATA%\\MinGit, sin permisos de administrador."""
import os, urllib.request, zipfile, io
URL = 'https://github.com/git-for-windows/git/releases/download/v2.56.1.windows.2/MinGit-2.56.1.2-64-bit.zip'
DEST = os.path.join(os.environ['LOCALAPPDATA'], 'MinGit')
with urllib.request.urlopen(URL, timeout=300) as r:
    data = r.read()
zipfile.ZipFile(io.BytesIO(data)).extractall(DEST)
print('ok', os.path.join(DEST, 'cmd', 'git.exe'), os.path.exists(os.path.join(DEST, 'cmd', 'git.exe')))
