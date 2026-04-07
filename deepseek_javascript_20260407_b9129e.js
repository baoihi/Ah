// ==UserScript==
// @name         Auto Click Tool - Full Version
// @namespace    http://tampermonkey.net/
// @version      2.0
// @license      MIT
// @description  Auto Click Tool with Circle Menu - For game supporter
// @author       Supporter
// @icon         https://i.postimg.cc/3wJFzXWv/resized-image.jpg
// @match        *://thieunien3q.xyz/*
// @match        *://*/*
// @grant        GM_addStyle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';
    
    // ========== Kiem tra web dich ==========
    const isTargetSite = window.location.hostname.includes('thieunien3q.xyz');
    
    // ========== Bien chinh ==========
    let coordinates = GM_getValue('clickCoords', []);
    let isRunning = false;
    let intervalId = null;
    let clickInterval = GM_getValue('clickInterval', 2000);
    let isRecordingMode = false;
    let pendingSetIndex = null;
    
    // Drag variables
    let isDraggingFab = false;
    let dragStarted = false;
    let dragOffsetX = 0, dragOffsetY = 0;
    let panelDragging = false;
    let panelOffsetX, panelOffsetY;
    
    // Kiem tra menu da ton tai
    if (document.querySelector('.autoClick-fab')) return;
    
    // ========== CSS ==========
    GM_addStyle(`
        .autoClick-fab {
            position: fixed;
            bottom: 80px;
            right: 20px;
            width: 55px;
            height: 55px;
            border-radius: 50%;
            background: #00adb5;
            box-shadow: 0 4px 15px rgba(0,0,0,0.3);
            z-index: 999999;
            cursor: grab;
            overflow: hidden;
            border: 2px solid white;
            transition: transform 0.1s;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .autoClick-fab:active {
            cursor: grabbing;
            transform: scale(0.95);
        }
        .autoClick-fab img {
            width: 100%;
            height: 100%;
            border-radius: 50%;
            object-fit: cover;
            pointer-events: none;
        }
        .autoClick-panel {
            position: fixed;
            bottom: 150px;
            right: 20px;
            width: 360px;
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
            border-radius: 16px;
            border: 1px solid #00adb5;
            color: white;
            font-family: 'Segoe UI', Arial, sans-serif;
            font-size: 13px;
            z-index: 999998;
            box-shadow: 0 8px 25px rgba(0,0,0,0.5);
            display: none;
            backdrop-filter: blur(5px);
        }
        .autoClick-panel.show { display: block; }
        .panel-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 15px;
            background: rgba(0,173,181,0.2);
            border-bottom: 1px solid #00adb5;
            border-radius: 16px 16px 0 0;
            cursor: grab;
        }
        .panel-header:active { cursor: grabbing; }
        .panel-title { font-weight: bold; color: #00adb5; font-size: 14px; }
        .panel-close {
            background: #ff4757;
            border: none;
            color: white;
            width: 26px;
            height: 26px;
            border-radius: 50%;
            cursor: pointer;
            font-size: 14px;
        }
        .panel-content { padding: 12px; max-height: 450px; overflow-y: auto; }
        
        /* Warning banner */
        .warning-banner {
            background: #ff4757;
            color: white;
            padding: 8px;
            border-radius: 8px;
            text-align: center;
            margin-bottom: 10px;
            font-size: 11px;
        }
        
        /* Status recording */
        .status-recording {
            text-align: center;
            padding: 8px;
            border-radius: 8px;
            margin-bottom: 10px;
            font-weight: bold;
            background: #2a2a3b;
        }
        .status-recording.recording { background: #00adb5; color: white; }
        
        /* Buttons */
        .btn-record {
            width: 100%;
            background: #ffa502;
            border: none;
            color: white;
            padding: 10px;
            border-radius: 8px;
            font-weight: bold;
            cursor: pointer;
            margin-bottom: 8px;
        }
        .btn-record.disabled {
            background: #555;
            cursor: not-allowed;
            opacity: 0.6;
        }
        
        /* Coord list */
        .coord-list { 
            max-height: 250px; 
            overflow-y: auto; 
            background: #0f0f1a; 
            border-radius: 8px; 
            margin: 10px 0; 
            padding: 5px;
        }
        .coord-item { 
            display: flex; 
            justify-content: space-between; 
            align-items: center; 
            padding: 8px; 
            margin: 4px 0; 
            background: #1e1e2e; 
            border-radius: 6px; 
            font-family: monospace;
        }
        .coord-number {
            font-weight: bold;
            color: #00adb5;
            min-width: 35px;
        }
        
        /* Button groups */
        .btn-group { display: flex; gap: 8px; margin: 10px 0; }
        .btn-group button { flex: 1; padding: 8px; border: none; border-radius: 6px; cursor: pointer; font-weight: bold; }
        .btn-start { background: #00adb5; color: white; }
        .btn-stop { background: #ff4757; color: white; }
        .btn-clear { background: #2d2d44; color: white; }
        .btn-click { background: #ffa502; color: white; }
        .btn-add { background: #00adb5; color: white; font-size: 16px; font-weight: bold; }
        .btn-group button.disabled {
            background: #555;
            cursor: not-allowed;
            opacity: 0.6;
        }
        
        /* Interval group */
        .interval-group { display: flex; gap: 8px; align-items: center; margin: 10px 0; }
        .interval-group input { flex: 1; background: #0f0f1a; border: 1px solid #00adb5; color: white; border-radius: 6px; padding: 6px; text-align: center; }
        .btn-set { background: #00adb5; color: white; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; }
        
        /* Status */
        .status { font-size: 11px; text-align: center; margin-top: 8px; color: #aaa; }
        
        /* Preview dot */
        .coord-preview {
            position: fixed;
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: red;
            pointer-events: none;
            z-index: 1000000;
            transform: translate(-50%, -50%);
            box-shadow: 0 0 5px red;
        }
        
        @media (max-width: 768px) {
            .autoClick-panel { width: 300px; right: 10px; bottom: 130px; }
            .autoClick-fab { bottom: 70px; right: 10px; width: 50px; height: 50px; }
        }
    `);
    
    // ========== TAO MENU ==========
    const fab = document.createElement('div');
    fab.className = 'autoClick-fab';
    fab.innerHTML = '<img src="https://i.postimg.cc/3wJFzXWv/resized-image.jpg" alt="Tool">';
    document.body.appendChild(fab);
    
    const panel = document.createElement('div');
    panel.className = 'autoClick-panel';
    
    let warningHtml = '';
    if (!isTargetSite) {
        warningHtml = '<div class="warning-banner">⚠️ Tool chi hoat dong tren thieunien3q.xyz! Web hien tai khong ho tro auto click.</div>';
    }
    
    panel.innerHTML = `
        <div class="panel-header" id="panelHeader">
            <span class="panel-title">Auto Click Tool</span>
            <button class="panel-close" id="closePanelBtn">X</button>
        </div>
        <div class="panel-content">
            ${warningHtml}
            <div class="status-recording" id="recordingStatus">[OFF] Get Coordinate Mode: OFF</div>
            <button class="btn-record ${!isTargetSite ? 'disabled' : ''}" id="recordModeBtn" ${!isTargetSite ? 'disabled' : ''}>[ON] ENABLE GET COORDINATE MODE</button>
            <div style="font-size:11px; color:#ffa502; margin:5px 0;">⚠️ Mode will turn OFF automatically after 1 click</div>
            
            <div class="coord-list" id="coordList"></div>
            
            <div class="btn-group">
                <button class="btn-add ${!isTargetSite ? 'disabled' : ''}" id="addEmptyBtn" ${!isTargetSite ? 'disabled' : ''}>+ Add Clicker</button>
                <button class="btn-clear ${!isTargetSite ? 'disabled' : ''}" id="clearAllBtn" ${!isTargetSite ? 'disabled' : ''}>Clear All</button>
            </div>
            <div class="btn-group">
                <button class="btn-click ${!isTargetSite ? 'disabled' : ''}" id="clickOnceBtn" ${!isTargetSite ? 'disabled' : ''}>Test Click All</button>
            </div>
            <div class="btn-group">
                <button class="btn-start ${!isTargetSite ? 'disabled' : ''}" id="startBtn" ${!isTargetSite ? 'disabled' : ''}>START AUTO CLICK</button>
                <button class="btn-stop ${!isTargetSite ? 'disabled' : ''}" id="stopBtn" ${!isTargetSite ? 'disabled' : ''}>STOP</button>
            </div>
            <div class="interval-group">
                <span>Interval (ms):</span>
                <input type="number" id="intervalInput" value="${clickInterval}" step="100" ${!isTargetSite ? 'disabled' : ''}>
                <button class="btn-set ${!isTargetSite ? 'disabled' : ''}" id="setIntervalBtn" ${!isTargetSite ? 'disabled' : ''}>Set</button>
            </div>
            <div class="status" id="statusText">[STOP] (${getValidCount()}/${coordinates.length} clickers)</div>
        </div>
    `;
    document.body.appendChild(panel);
    
    // Neu khong phai web dich thi chi hien menu, khong co chuc nang
    if (!isTargetSite) {
        setupDragAndDropOnly();
        fab.addEventListener('click', () => panel.classList.toggle('show'));
        document.getElementById('closePanelBtn').addEventListener('click', () => panel.classList.remove('show'));
        console.log('Auto Click Tool: Dang o web khong ho tro');
        return;
    }
    
    // ========== PREVIEW DOT ==========
    let previewDot = null;
    
    function showPreviewDot(x, y) {
        if (!previewDot) {
            previewDot = document.createElement('div');
            previewDot.className = 'coord-preview';
            document.body.appendChild(previewDot);
        }
        previewDot.style.left = x + 'px';
        previewDot.style.top = y + 'px';
    }
    
    function hidePreviewDot() {
        if (previewDot) {
            previewDot.remove();
            previewDot = null;
        }
    }
    
    // ========== DRAG & DROP ==========
    function setupDragAndDrop() {
        // Drag fab
        fab.addEventListener('mousedown', (e) => {
            if (e.target === fab || fab.contains(e.target)) {
                isDraggingFab = true;
                dragStarted = false;
                dragOffsetX = e.clientX - fab.offsetLeft;
                dragOffsetY = e.clientY - fab.offsetTop;
                fab.style.cursor = 'grabbing';
                fab.style.transition = 'none';
                e.preventDefault();
                e.stopPropagation();
            }
        });
        
        fab.addEventListener('touchstart', (e) => {
            const touch = e.touches[0];
            isDraggingFab = true;
            dragStarted = false;
            dragOffsetX = touch.clientX - fab.offsetLeft;
            dragOffsetY = touch.clientY - fab.offsetTop;
            fab.style.cursor = 'grabbing';
            fab.style.transition = 'none';
            e.preventDefault();
            e.stopPropagation();
        });
        
        window.addEventListener('mousemove', (e) => {
            if (isDraggingFab) {
                dragStarted = true;
                let left = e.clientX - dragOffsetX;
                let top = e.clientY - dragOffsetY;
                left = Math.max(0, Math.min(window.innerWidth - fab.offsetWidth, left));
                top = Math.max(0, Math.min(window.innerHeight - fab.offsetHeight, top));
                fab.style.left = left + 'px';
                fab.style.top = top + 'px';
                fab.style.right = 'auto';
                fab.style.bottom = 'auto';
            }
        });
        
        window.addEventListener('touchmove', (e) => {
            if (isDraggingFab) {
                dragStarted = true;
                const touch = e.touches[0];
                let left = touch.clientX - dragOffsetX;
                let top = touch.clientY - dragOffsetY;
                left = Math.max(0, Math.min(window.innerWidth - fab.offsetWidth, left));
                top = Math.max(0, Math.min(window.innerHeight - fab.offsetHeight, top));
                fab.style.left = left + 'px';
                fab.style.top = top + 'px';
                fab.style.right = 'auto';
                fab.style.bottom = 'auto';
                e.preventDefault();
            }
        });
        
        window.addEventListener('mouseup', () => {
            if (isDraggingFab) {
                isDraggingFab = false;
                fab.style.cursor = 'grab';
                fab.style.transition = '';
                setTimeout(() => {
                    if (!dragStarted) {
                        panel.classList.toggle('show');
                    }
                    dragStarted = false;
                }, 10);
            }
        });
        
        window.addEventListener('touchend', () => {
            if (isDraggingFab) {
                isDraggingFab = false;
                fab.style.cursor = 'grab';
                fab.style.transition = '';
                setTimeout(() => {
                    if (!dragStarted) {
                        panel.classList.toggle('show');
                    }
                    dragStarted = false;
                }, 10);
            }
        });
        
        // Drag panel
        const panelHeader = document.getElementById('panelHeader');
        panelHeader.addEventListener('mousedown', (e) => {
            if (e.target === panelHeader || e.target.classList.contains('panel-title')) {
                panelDragging = true;
                panelOffsetX = e.clientX - panel.offsetLeft;
                panelOffsetY = e.clientY - panel.offsetTop;
                panel.style.cursor = 'grabbing';
                e.preventDefault();
            }
        });
        
        panelHeader.addEventListener('touchstart', (e) => {
            const touch = e.touches[0];
            panelDragging = true;
            panelOffsetX = touch.clientX - panel.offsetLeft;
            panelOffsetY = touch.clientY - panel.offsetTop;
            e.preventDefault();
        });
        
        window.addEventListener('mousemove', (e) => {
            if (panelDragging) {
                let left = e.clientX - panelOffsetX;
                let top = e.clientY - panelOffsetY;
                left = Math.min(window.innerWidth - panel.offsetWidth, Math.max(0, left));
                top = Math.min(window.innerHeight - panel.offsetHeight, Math.max(0, top));
                panel.style.left = left + 'px';
                panel.style.top = top + 'px';
                panel.style.right = 'auto';
                panel.style.bottom = 'auto';
            }
        });
        
        window.addEventListener('touchmove', (e) => {
            if (panelDragging) {
                const touch = e.touches[0];
                let left = touch.clientX - panelOffsetX;
                let top = touch.clientY - panelOffsetY;
                left = Math.min(window.innerWidth - panel.offsetWidth, Math.max(0, left));
                top = Math.min(window.innerHeight - panel.offsetHeight, Math.max(0, top));
                panel.style.left = left + 'px';
                panel.style.top = top + 'px';
                panel.style.right = 'auto';
                panel.style.bottom = 'auto';
                e.preventDefault();
            }
        });
        
        window.addEventListener('mouseup', () => { panelDragging = false; panel.style.cursor = 'default'; });
        window.addEventListener('touchend', () => { panelDragging = false; });
    }
    
    function setupDragAndDropOnly() {
        // Chi co keo tha, khong co chuc nang click
        fab.addEventListener('mousedown', (e) => {
            isDraggingFab = true;
            dragOffsetX = e.clientX - fab.offsetLeft;
            dragOffsetY = e.clientY - fab.offsetTop;
            fab.style.cursor = 'grabbing';
            e.preventDefault();
        });
        
        window.addEventListener('mousemove', (e) => {
            if (isDraggingFab) {
                let left = e.clientX - dragOffsetX;
                let top = e.clientY - dragOffsetY;
                left = Math.max(0, Math.min(window.innerWidth - fab.offsetWidth, left));
                top = Math.max(0, Math.min(window.innerHeight - fab.offsetHeight, top));
                fab.style.left = left + 'px';
                fab.style.top = top + 'px';
                fab.style.right = 'auto';
                fab.style.bottom = 'auto';
            }
        });
        
        window.addEventListener('mouseup', () => {
            isDraggingFab = false;
            fab.style.cursor = 'grab';
        });
    }
    
    // ========== CORE FUNCTIONS ==========
    function getValidCount() {
        return coordinates.filter(c => c.x !== 0 || c.y !== 0).length;
    }
    
    function performClick(x, y) {
        const canvas = document.querySelector('canvas');
        if (!canvas) { console.warn('Canvas not found'); return false; }
        const rect = canvas.getBoundingClientRect();
        const screenX = rect.left + (x * rect.width / canvas.width);
        const screenY = rect.top + (y * rect.height / canvas.height);
        
        const flash = document.createElement('div');
        flash.style.cssText = `position:fixed; left:${screenX}px; top:${screenY}px; width:25px; height:25px; background:#00adb5; border-radius:50%; transform:translate(-50%,-50%); pointer-events:none; z-index:999999; transition:all 0.2s ease;`;
        document.body.appendChild(flash);
        setTimeout(() => { flash.style.transform = 'translate(-50%,-50%) scale(2)'; flash.style.opacity = '0'; setTimeout(() => flash.remove(), 200); }, 10);
        
        const event = new MouseEvent('click', { clientX: screenX, clientY: screenY, bubbles: true });
        canvas.dispatchEvent(event);
        console.log(`Click at (${Math.round(x)}, ${Math.round(y)})`);
        return true;
    }
    
    function addEmptyClicker() {
        if (coordinates.length >= 10) { alert('Max 10 clickers!'); return; }
        coordinates.push({ x: 0, y: 0 });
        GM_setValue('clickCoords', coordinates);
        renderCoordList();
        console.log(`Added empty clicker #${coordinates.length}`);
    }
    
    function updateCoordinate(index, x, y) {
        if (index >= 0 && index < coordinates.length) {
            coordinates[index] = { x: Math.round(x), y: Math.round(y) };
            GM_setValue('clickCoords', coordinates);
            renderCoordList();
            console.log(`Updated clicker #${index + 1} to (${Math.round(x)}, ${Math.round(y)})`);
        }
    }
    
    function removeCoordinate(index) {
        coordinates.splice(index, 1);
        GM_setValue('clickCoords', coordinates);
        renderCoordList();
        if (coordinates.length === 0 && isRunning) stopAutoClick();
    }
    
    function clearAllCoordinates() {
        if (confirm('Clear all clickers?')) {
            coordinates = [];
            GM_setValue('clickCoords', coordinates);
            renderCoordList();
            if (isRunning) stopAutoClick();
        }
    }
    
    function clickAllCoordinates() { 
        if (!isRunning) return; 
        console.log(`Auto clicking ${getValidCount()} positions...`);
        for (let coord of coordinates) {
            if (coord.x !== 0 || coord.y !== 0) {
                performClick(coord.x, coord.y);
            }
        }
    }
    
    function startAutoClick() {
        if (getValidCount() === 0) { alert('No valid coordinates! Please add and set coordinates first.'); return; }
        if (isRunning) return;
        isRunning = true;
        intervalId = setInterval(clickAllCoordinates, clickInterval);
        updateStatus();
        console.log(`Auto click STARTED, interval ${clickInterval}ms`);
    }
    
    function stopAutoClick() {
        if (intervalId) { clearInterval(intervalId); intervalId = null; }
        isRunning = false;
        updateStatus();
        console.log('Auto click STOPPED');
    }
    
    function testClickAll() {
        if (getValidCount() === 0) { alert('No valid coordinates!'); return; }
        console.log(`Test clicking ${getValidCount()} positions...`);
        for (let coord of coordinates) {
            if (coord.x !== 0 || coord.y !== 0) {
                performClick(coord.x, coord.y);
            }
        }
    }
    
    function updateInterval() {
        let newInterval = parseInt(document.getElementById('intervalInput').value);
        if (newInterval >= 100) {
            clickInterval = newInterval;
            GM_setValue('clickInterval', clickInterval);
            if (isRunning) { stopAutoClick(); startAutoClick(); }
            updateStatus();
            console.log(`Interval updated to ${clickInterval}ms`);
        } else alert('Interval must be >= 100ms');
    }
    
    // ========== GET COORDINATE MODE ==========
    function enableRecordMode() {
        if (isRecordingMode) return;
        isRecordingMode = true;
        
        const recordBtn = document.getElementById('recordModeBtn');
        const statusDiv = document.getElementById('recordingStatus');
        
        recordBtn.textContent = '[ON] GET COORDINATE MODE ACTIVE';
        statusDiv.innerHTML = '[ACTIVE] Click on player to SET coordinate - Mode will turn OFF after 1 click';
        statusDiv.className = 'status-recording recording';
        console.log('Get coordinate mode ENABLED');
        
        const canvas = document.querySelector('canvas');
        if (canvas) {
            canvas.addEventListener('mousemove', onCanvasMouseMove);
            canvas.addEventListener('mouseleave', () => hidePreviewDot());
        }
    }
    
    function disableRecordMode() {
        if (!isRecordingMode) return;
        isRecordingMode = false;
        
        const recordBtn = document.getElementById('recordModeBtn');
        const statusDiv = document.getElementById('recordingStatus');
        
        recordBtn.textContent = '[ON] ENABLE GET COORDINATE MODE';
        statusDiv.innerHTML = '[OFF] Get Coordinate Mode: OFF';
        statusDiv.className = 'status-recording';
        console.log('Get coordinate mode DISABLED');
        
        hidePreviewDot();
        const canvas = document.querySelector('canvas');
        if (canvas) {
            canvas.removeEventListener('mousemove', onCanvasMouseMove);
        }
    }
    
    function onCanvasMouseMove(e) {
        if (!isRecordingMode) return;
        const canvas = document.querySelector('canvas');
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
            showPreviewDot(e.clientX, e.clientY);
        } else {
            hidePreviewDot();
        }
    }
    
    function handleCanvasClick(e) {
        if (!isRecordingMode) return;
        
        const canvas = document.querySelector('canvas');
        if (!canvas) return;
        
        let clientX, clientY;
        if (e.touches) { 
            clientX = e.touches[0].clientX; 
            clientY = e.touches[0].clientY; 
            e.preventDefault(); 
        } else { 
            clientX = e.clientX; 
            clientY = e.clientY; 
        }
        
        const rect = canvas.getBoundingClientRect();
        if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
            const x = (clientX - rect.left) * (canvas.width / rect.width);
            const y = (clientY - rect.top) * (canvas.height / rect.height);
            
            if (pendingSetIndex !== null && pendingSetIndex < coordinates.length) {
                updateCoordinate(pendingSetIndex, x, y);
                pendingSetIndex = null;
            } else {
                const emptyIndex = coordinates.findIndex(c => c.x === 0 && c.y === 0);
                if (emptyIndex !== -1) {
                    updateCoordinate(emptyIndex, x, y);
                } else {
                    alert('No empty or selected clicker! Click "Set" on a clicker first.');
                }
            }
            
            // Flash effect
            const flash = document.createElement('div');
            flash.style.cssText = `position:fixed; left:${clientX}px; top:${clientY}px; width:30px; height:30px; background:#00adb5; border-radius:50%; transform:translate(-50%,-50%); pointer-events:none; z-index:999999; transition:all 0.2s ease;`;
            document.body.appendChild(flash);
            setTimeout(() => { flash.style.transform = 'translate(-50%,-50%) scale(2)'; flash.style.opacity = '0'; setTimeout(() => flash.remove(), 200); }, 10);
            
            // AUTO TURN OFF after 1 click
            disableRecordMode();
        }
    }
    
    // ========== RENDER COORD LIST ==========
    function renderCoordList() {
        const container = document.getElementById('coordList');
        if (!container) return;
        
        if (coordinates.length === 0) {
            container.innerHTML = '<div style="text-align:center; padding:15px; color:#666;">[ No clickers ]<br>Press "+ Add Clicker" to add</div>';
            updateStatus();
            return;
        }
        
        let html = '';
        coordinates.forEach((coord, index) => {
            let num = index + 1;
            let isSet = (coord.x !== 0 || coord.y !== 0);
            let coordDisplay = isSet ? `(${coord.x}, ${coord.y})` : '(not set)';
            let setColor = isSet ? '#00adb5' : '#ff4757';
            html += `
                <div class="coord-item">
                    <span class="coord-number">#${num}</span>
                    <span style="flex:1; text-align:center; color:${setColor};">${coordDisplay}</span>
                    <div>
                        <button class="set-btn" data-idx="${index}">Set</button>
                        <button class="test-btn" data-idx="${index}">Test</button>
                        <button class="remove-btn" data-idx="${index}">Del</button>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
        
        document.querySelectorAll('.set-btn').forEach(btn => {
            btn.addEventListener('click', (e) => { 
                e.stopPropagation();
                const idx = parseInt(btn.dataset.idx);
                pendingSetIndex = idx;
                enableRecordMode();
                console.log(`Get coordinate mode ON - Click on player to set clicker #${idx + 1}`);
                alert(`Get coordinate mode ON\nClick on the player to set Clicker #${idx + 1}`);
            });
        });
        
        document.querySelectorAll('.test-btn').forEach(btn => {
            btn.addEventListener('click', (e) => { 
                e.stopPropagation();
                const idx = parseInt(btn.dataset.idx); 
                if (coordinates[idx].x !== 0 || coordinates[idx].y !== 0) {
                    performClick(coordinates[idx].x, coordinates[idx].y); 
                } else {
                    alert(`Clicker #${idx + 1} has no coordinates! Click "Set" first.`);
                }
            });
        });
        
        document.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', (e) => { 
                e.stopPropagation();
                const idx = parseInt(btn.dataset.idx); 
                removeCoordinate(idx); 
            });
        });
        updateStatus();
    }
    
    function updateStatus() {
        const statusEl = document.getElementById('statusText');
        if (statusEl) {
            if (isRunning) {
                statusEl.innerHTML = `[RUNNING] Interval: ${clickInterval}ms | ${getValidCount()}/${coordinates.length} clickers`;
                statusEl.style.color = '#00adb5';
            } else {
                statusEl.innerHTML = `[STOPPED] ${getValidCount()}/${coordinates.length} clickers`;
                statusEl.style.color = '#aaa';
            }
        }
    }
    
    // ========== BIND EVENTS ==========
    setupDragAndDrop();
    
    fab.addEventListener('click', () => panel.classList.toggle('show'));
    document.getElementById('closePanelBtn').addEventListener('click', () => panel.classList.remove('show'));
    document.getElementById('recordModeBtn').addEventListener('click', enableRecordMode);
    document.getElementById('addEmptyBtn').addEventListener('click', addEmptyClicker);
    document.getElementById('clearAllBtn').addEventListener('click', clearAllCoordinates);
    document.getElementById('clickOnceBtn').addEventListener('click', testClickAll);
    document.getElementById('startBtn').addEventListener('click', startAutoClick);
    document.getElementById('stopBtn').addEventListener('click', stopAutoClick);
    document.getElementById('setIntervalBtn').addEventListener('click', updateInterval);
    
    document.addEventListener('click', handleCanvasClick);
    document.addEventListener('touchstart', handleCanvasClick);
    
    renderCoordList();
    
    console.log('========================================');
    console.log('Auto Click Tool READY!');
    console.log('========================================');
    console.log('INSTRUCTIONS:');
    console.log('1. Press "+ Add Clicker" to add clicker #1, #2, #3...');
    console.log('2. Press "Set" on a clicker, then CLICK on player to save coordinates');
    console.log('3. Get coordinate mode turns OFF automatically after 1 click');
    console.log('4. Press "START AUTO CLICK" to begin');
    console.log('========================================');
})();