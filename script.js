// DOM Elements
const dropZone = document.getElementById('dropZone');
const pdfInput = document.getElementById('pdfInput');
const fileList = document.getElementById('fileList');
const fileCount = document.getElementById('fileCount');
const mergeBtn = document.getElementById('mergeBtn');
const downloadLink = document.getElementById('downloadLink');
const status = document.getElementById('status');
const removeBtn = document.getElementById('removeBtn');
const moveUpBtn = document.getElementById('moveUpBtn');
const moveDownBtn = document.getElementById('moveDownBtn');
const clearBtn = document.getElementById('clearBtn');
const resetBtn = document.getElementById('resetBtn');
const previewSection = document.getElementById('previewSection');
const prevPageBtn = document.getElementById('prevPageBtn');
const nextPageBtn = document.getElementById('nextPageBtn');
const pageInput = document.getElementById('pageInput');
const pageCount = document.getElementById('pageCount');
const zoomInBtn = document.getElementById('zoomInBtn');
const zoomOutBtn = document.getElementById('zoomOutBtn');
const fitWidthBtn = document.getElementById('fitWidthBtn');
const thumbs = document.getElementById('thumbs');
const pdfPreview = document.getElementById('pdfPreview');

// State
let files = [];
let selectedIndices = [];
let mergedPdfBlob = null;
let pdfDoc = null;
let pageNum = 1;
let zoom = 1.2;

// File handling functions
function updateFileCounter() {
    fileCount.textContent = `${files.length} file${files.length !== 1 ? 's' : ''}`;
}

function updateFileList() {
    fileList.innerHTML = files.length
        ? files.map((f, i) => `
            <div class="file-item${selectedIndices.includes(i) ? ' selected' : ''}" 
                data-idx="${i}" 
                draggable="true">
                <span>${f.name}</span>
                <span class="file-size">${formatFileSize(f.size)}</span>
            </div>
        `).join('')
        : '<div class="empty-list">No files selected</div>';
    updateFileCounter();
    
    // Add drag and drop handlers to each file item
    const fileItems = fileList.querySelectorAll('.file-item');
    fileItems.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragend', handleDragEnd);
        item.addEventListener('dragover', handleDragOver);
        item.addEventListener('dragenter', handleDragEnter);
        item.addEventListener('dragleave', handleDragLeave);
        item.addEventListener('drop', handleDrop);
    });
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Drag and Drop Handlers
let draggedItem = null;

function handleDragStart(e) {
    draggedItem = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.idx);
    
    // Add a slight delay to make the drag visual more noticeable
    requestAnimationFrame(() => {
        this.style.opacity = '0.9';
    });
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    this.style.opacity = '';
    
    // Clean up all drag-related classes
    const items = fileList.querySelectorAll('.file-item');
    items.forEach(item => {
        item.classList.remove('drag-target', 'drag-over-top', 'drag-over-bottom');
    });
    draggedItem = null;
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    if (this === draggedItem) return;
    
    // Calculate whether we're in the top or bottom half of the element
    const rect = this.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const isAbove = e.clientY < midY;
    
    // Remove all drag-over classes from all items first
    document.querySelectorAll('.file-item').forEach(item => {
        if (item !== this && item !== draggedItem) {
            item.classList.remove('drag-target', 'drag-over-top', 'drag-over-bottom');
        }
    });
    
    // Add the appropriate classes to the current target
    this.classList.add('drag-target');
    this.classList.toggle('drag-over-top', isAbove);
    this.classList.toggle('drag-over-bottom', !isAbove);
    
    return false;
}

function handleDragEnter(e) {
    if (this !== draggedItem) {
        this.classList.add('drag-target');
    }
}

function handleDragLeave(e) {
    // Only remove classes if we're actually leaving this element (not entering a child element)
    const rect = this.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX >= rect.right ||
        e.clientY < rect.top || e.clientY >= rect.bottom) {
        this.classList.remove('drag-target', 'drag-over-top', 'drag-over-bottom');
    }
}

function handleDrop(e) {
    e.preventDefault();
    if (this === draggedItem) return;
    
    // Clean up drag-over states
    this.classList.remove('drag-over', 'drag-over-top', 'drag-over-bottom');
    fileList.classList.remove('show-drop-target');

    const fromIndex = parseInt(draggedItem.dataset.idx);
    const toIndex = parseInt(this.dataset.idx);

    // Reorder the files array
    const [movedFile] = files.splice(fromIndex, 1);
    files.splice(toIndex, 0, movedFile);

    // Update selected indices
    selectedIndices = selectedIndices.map(idx => {
        if (idx === fromIndex) return toIndex;
        if (fromIndex < toIndex && idx > fromIndex && idx <= toIndex) return idx - 1;
        if (fromIndex > toIndex && idx >= toIndex && idx < fromIndex) return idx + 1;
        return idx;
    });

    updateFileList();
    hidePreview();
}

function addFiles(newFiles) {
    for (const file of newFiles) {
        if (file.type === 'application/pdf' && !files.some(f => f.name === file.name && f.size === f.size)) {
            files.push(file);
        }
    }
    updateFileList();
    setStatus(`${newFiles.length} file(s) added.`);
    hidePreview();
}

// Event Listeners
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.style.borderColor = 'var(--primary)';
});

dropZone.addEventListener('dragleave', () => {
    dropZone.style.borderColor = '';
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.style.borderColor = '';
    addFiles(Array.from(e.dataTransfer.files));
});

pdfInput.addEventListener('change', (e) => {
    addFiles(Array.from(e.target.files));
});

fileList.addEventListener('click', (e) => {
    const item = e.target.closest('.file-item');
    if (!item) return;
    
    const idx = Number(item.dataset.idx);
    if (e.ctrlKey || e.metaKey) {
        const index = selectedIndices.indexOf(idx);
        if (index > -1) {
            selectedIndices.splice(index, 1);
        } else {
            selectedIndices.push(idx);
        }
    } else {
        selectedIndices = [idx];
    }
    updateFileList();
});

removeBtn.addEventListener('click', () => {
    if (!selectedIndices.length) return;
    files = files.filter((_, i) => !selectedIndices.includes(i));
    selectedIndices = [];
    updateFileList();
    hidePreview();
});

function moveFiles(direction) {
    if (!selectedIndices.length) return;
    selectedIndices.sort(direction === 'up' ? (a, b) => a - b : (a, b) => b - a);
    
    for (const idx of selectedIndices) {
        const newIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (newIdx >= 0 && newIdx < files.length && !selectedIndices.includes(newIdx)) {
            [files[idx], files[newIdx]] = [files[newIdx], files[idx]];
            selectedIndices = selectedIndices.map(i => i === idx ? newIdx : i);
        }
    }
    updateFileList();
}

moveUpBtn.addEventListener('click', () => moveFiles('up'));
moveDownBtn.addEventListener('click', () => moveFiles('down'));

clearBtn.addEventListener('click', () => {
    files = [];
    selectedIndices = [];
    updateFileList();
    hidePreview();
    setStatus('All files cleared.');
});

resetBtn.addEventListener('click', () => {
    hidePreview();
    setStatus('Preview reset.');
});

// PDF Merging and Preview
async function mergePDFs() {
    if (files.length < 2) {
        setError('Select at least 2 PDF files.');
        return;
    }
    
    setStatus('Merging PDFs...');
    mergeBtn.disabled = true;
    
    try {
        const mergedPdf = await PDFLib.PDFDocument.create();
        
        for (const file of files) {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await PDFLib.PDFDocument.load(arrayBuffer);
            const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
            copiedPages.forEach(page => mergedPdf.addPage(page));
        }
        
        const mergedBytes = await mergedPdf.save();
        mergedPdfBlob = new Blob([mergedBytes], { type: 'application/pdf' });
        downloadLink.href = URL.createObjectURL(mergedPdfBlob);
        downloadLink.style.display = 'inline-block';
        
        setSuccess('PDFs merged successfully!');
        showPreview();
        await loadPreview(mergedPdfBlob);
    } catch (err) {
        setError('Error merging PDFs: ' + err.message);
        hidePreview();
    } finally {
        mergeBtn.disabled = false;
    }
}

mergeBtn.addEventListener('click', mergePDFs);

// Preview Functions
async function loadPreview(blob) {
    try {
        // Revoke any existing object URL to prevent memory leaks
        if (pdfDoc && pdfDoc.url) {
            URL.revokeObjectURL(pdfDoc.url);
        }

        const url = URL.createObjectURL(blob);
        pdfDoc = await pdfjsLib.getDocument(url).promise;
        pdfDoc.url = url; // Store URL for cleanup
        pageNum = 1;
        zoom = 1.2;
        pageCount.textContent = `/ ${pdfDoc.numPages}`;
        await renderPage();
        await renderThumbs();
    } catch (error) {
        console.error('Error loading preview:', error);
        setError('Error loading preview. Please try again.');
    }
}

async function renderPage() {
    if (!pdfDoc) return;
    
    try {
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: zoom, rotation: 0 }); // Ensure 0 rotation
        
        pdfPreview.width = viewport.width;
        pdfPreview.height = viewport.height;
        
        const ctx = pdfPreview.getContext('2d');
        ctx.clearRect(0, 0, pdfPreview.width, pdfPreview.height);
        
        await page.render({
            canvasContext: ctx,
            viewport: viewport,
            intent: 'display'
        }).promise;
        
        pageInput.value = pageNum;
    } catch (error) {
        console.error('Error rendering page:', error);
        setError('Error rendering page. Please try again.');
    }
}

async function renderThumbs() {
    if (!pdfDoc) return;
    
    try {
        // Clear existing thumbnails
        thumbs.innerHTML = '';
        
        // Render all thumbnails
        for (let i = 1; i <= pdfDoc.numPages; i++) {
            const page = await pdfDoc.getPage(i);
            const viewport = page.getViewport({ scale: 0.2, rotation: 0 });
            const canvas = document.createElement('canvas');
            
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.dataset.pageNum = i;
            
            const ctx = canvas.getContext('2d', { alpha: false });
            
            await page.render({
                canvasContext: ctx,
                viewport: viewport,
                intent: 'display'
            }).promise;
            
            if (i === pageNum) {
                canvas.classList.add('selected');
            }
            
            // Use navigateToPage for consistent navigation
            canvas.addEventListener('click', () => {
                navigateToPage(i);
            });
            
            thumbs.appendChild(canvas);
        }
    } catch (error) {
        console.error('Error rendering thumbnails:', error);
        setError('Error rendering thumbnails. Please try again.');
    }
}

// Navigation and Zoom Controls
async function navigateToPage(newPageNum) {
    if (!pdfDoc) return;
    
    // Ensure page number is within valid range
    newPageNum = Math.max(1, Math.min(newPageNum, pdfDoc.numPages));
    
    if (pageNum === newPageNum) return;
    
    pageNum = newPageNum;
    await renderPage();
    
    // Update thumbnail selection without re-rendering all thumbnails
    const thumbnails = thumbs.querySelectorAll('canvas');
    thumbnails.forEach(thumb => {
        thumb.classList.toggle('selected', parseInt(thumb.dataset.pageNum) === pageNum);
    });
    
    // Scroll the selected thumbnail into view
    const selectedThumb = thumbs.querySelector('canvas.selected');
    if (selectedThumb) {
        selectedThumb.scrollIntoView({
            behavior: 'smooth',
            inline: 'center',
            block: 'nearest'
        });
    }
    
    // Update page input
    pageInput.value = pageNum;
}

prevPageBtn.addEventListener('click', () => {
    if (pageNum <= 1) return;
    navigateToPage(pageNum - 1);
});

nextPageBtn.addEventListener('click', () => {
    if (!pdfDoc || pageNum >= pdfDoc.numPages) return;
    navigateToPage(pageNum + 1);
});

pageInput.addEventListener('change', () => {
    const num = parseInt(pageInput.value);
    if (num >= 1 && num <= pdfDoc.numPages) {
        navigateToPage(num);
    } else {
        // Reset to current page if input is invalid
        pageInput.value = pageNum;
    }
});

zoomInBtn.addEventListener('click', () => {
    zoom = Math.min(4, zoom * 1.2);
    renderPage();
});

zoomOutBtn.addEventListener('click', () => {
    zoom = Math.max(0.2, zoom / 1.2);
    renderPage();
});

fitWidthBtn.addEventListener('click', async () => {
    if (!pdfDoc) return;
    const page = await pdfDoc.getPage(pageNum);
    const viewportWidth = pdfPreview.parentElement.clientWidth - 32; // Account for padding
    const viewport = page.getViewport({ scale: 1 });
    zoom = viewportWidth / viewport.width;
    renderPage();
});

// UI Helper Functions
function showPreview() {
    previewSection.style.display = 'block';
}

function hidePreview() {
    previewSection.style.display = 'none';
    mergedPdfBlob = null;
    pdfDoc = null;
    downloadLink.style.display = 'none';
}

function setStatus(message) {
    status.className = 'status-message';
    status.textContent = message;
}

function setError(message) {
    status.className = 'status-message error';
    status.textContent = message;
}

function setSuccess(message) {
    status.className = 'status-message success';
    status.textContent = message;
}
