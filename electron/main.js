const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { register: registerLocalInference } = require('./lib/localInference');
const { register: registerWan2gp } = require('./lib/wan2gpProvider');
const { register: registerVork } = require('./lib/vorkProvider');
const { register: registerV2 } = require('./lib/v2Provider');
const { register: registerMap } = require('./lib/mapProvider');
const { register: registerFinn } = require('./lib/finnProvider');
const { register: registerShorts } = require('./lib/shortsProvider');
const { register: registerBlender } = require('./lib/blenderProvider');
const { register: registerRemotion } = require('./lib/remotionProvider');
const { register: registerManim } = require('./lib/manimProvider');
const { register: registerThreeExport } = require('./lib/threeProvider');

// Ubuntu 24.04+ sets kernel.apparmor_restrict_unprivileged_userns=1 which
// blocks Chromium's user namespace sandbox. The .deb package ships an AppArmor
// profile that grants the permission cleanly. When running the AppImage on an
// affected system, run once: sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0
// or pass --no-sandbox on the command line.
if (process.platform === 'linux') {
    app.commandLine.appendSwitch('disable-dev-shm-usage');
}

let mainWindow;

function createWindow() {
    const isMac = process.platform === 'darwin';

    mainWindow = new BrowserWindow({
        width: 1440,
        height: 900,
        minWidth: 1024,
        minHeight: 640,
        webPreferences: {
            webSecurity: false,
            contextIsolation: true,
            nodeIntegration: false,
            preload: path.join(__dirname, 'preload.js'),
        },
        ...(isMac ? { titleBarStyle: 'hiddenInset' } : {}),
        backgroundColor: '#0d0d0d',
        show: false,
        title: 'Open Generative AI',
    });

    const indexPath = path.join(__dirname, '../dist/index.html');
    // Hash route inside the built desktop UI. /studio/workflows is the Next.js
    // web app and is not served by this window (or by whatever owns port 3000).
    mainWindow.loadFile(indexPath, { hash: 'workflows' }).catch((err) => {
        console.error('Failed to load index.html:', err);
        mainWindow.show();
    });

    mainWindow.webContents.on('did-fail-load', (event, code, desc) => {
        console.error('did-fail-load:', code, desc);
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(() => {
    createWindow();
    registerLocalInference();
    registerWan2gp();
    registerVork();
    registerV2();
    registerMap();
    registerFinn();
    registerShorts();
    registerBlender();
    registerRemotion();
    registerManim();
    registerThreeExport();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
