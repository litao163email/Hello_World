// 地图足迹应用主逻辑

// 全局变量
let map;
let markers = [];
let footprints = [];
let selectedLatLng = null;

// 路径规划相关变量
let isPathMode = false;
let pathPoints = [];
let pathLine = null;
let pathMarkers = [];

// 初始化地图
function initMap() {
    // 深圳市中心坐标
    const shenzhenCenter = [22.5431, 114.0579];
    
    // 创建地图实例
    map = L.map('map').setView(shenzhenCenter, 12);
    
    // 尝试多个地图源，按优先级顺序
    const mapSources = [
        {
            name: '高德地图',
            url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
            attribution: '&copy; 高德地图',
            subdomains: ['1', '2', '3', '4']
        },
        {
            name: '腾讯地图',
            url: 'https://rt{s}.map.gtimg.com/realtimerender?z={z}&x={x}&y={y}&type=vector&style=0',
            attribution: '&copy; 腾讯地图',
            subdomains: ['0', '1', '2']
        },
        {
            name: 'OpenStreetMap',
            url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
            attribution: '&copy; OpenStreetMap contributors',
            subdomains: ['a', 'b', 'c']
        }
    ];
    
    // 显示加载提示
    const loadingElement = document.getElementById('mapLoading');
    
    // 添加第一个可用的地图源
    let mapLoaded = false;
    let currentSource = mapSources[0];
    
    for (const source of mapSources) {
        try {
            const tileLayer = L.tileLayer(source.url, {
                attribution: source.attribution,
                maxZoom: 18,
                subdomains: source.subdomains
            }).addTo(map);
            
            currentSource = source;
            
            // 监听瓦片加载事件
            tileLayer.on('tileload', function() {
                if (!mapLoaded) {
                    mapLoaded = true;
                    console.log('地图已加载:', source.name);
                    if (loadingElement) {
                        loadingElement.classList.add('hidden');
                    }
                }
            });
            
            // 监听加载错误
            tileLayer.on('tileerror', function() {
                console.warn('地图瓦片加载错误:', source.name);
            });
            
            // 如果成功加载，停止尝试其他源
            break;
        } catch (error) {
            console.warn('地图源加载失败:', source.name, error);
            continue;
        }
    }
    
    // 地图点击事件
    map.on('click', function(e) {
        if (isPathMode) {
            // 路径规划模式：添加路径点
            addPathPoint(e.latlng);
        } else {
            // 正常模式：添加足迹
            selectedLatLng = e.latlng;
            reverseGeocode(e.latlng.lat, e.latlng.lng);
            openModal('addModal');
        }
    });
    
    // 地图加载完成后的处理
    const mapContainer = document.getElementById('map');
    if (mapContainer) {
        // 地图初始化完成后也隐藏加载提示
        setTimeout(() => {
            if (loadingElement) {
                loadingElement.classList.add('hidden');
            }
        }, 3000);
    }
}

// 反向地理编码（将坐标转换为地址）
async function reverseGeocode(lat, lng) {
    const locationSpan = document.getElementById('selectedLocation');
    
    // 使用高德地图的逆地理编码API
    try {
        const response = await fetch(`https://restapi.amap.com/v3/geocode/regeo?key=1ae6458a0c4766d8230c7d7db5291f5d&location=${lng},${lat}&extensions=base`);
        const data = await response.json();
        
        if (data.status === '1' && data.regeocode) {
            const address = data.regeocode.formatted_address;
            // 简化地址显示，只显示城市和区域
            const simplifiedAddress = address.replace(/中华人民共和国|中国|广东省|深圳市|深圳/g, '').trim() || address;
            locationSpan.textContent = simplifiedAddress || address;
        } else {
            locationSpan.textContent = `深圳市 (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        }
    } catch (error) {
        console.warn('高德地图API调用失败:', error);
        // 备用方案：使用 OpenStreetMap Nominatim
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=zh-CN`);
            const data = await response.json();
            
            if (data.display_name) {
                const cityParts = data.display_name.split(',').slice(0, 4).join(',');
                locationSpan.textContent = cityParts;
            } else {
                locationSpan.textContent = `深圳市 (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
            }
        } catch (fallbackError) {
            console.error('所有地理编码服务均失败:', fallbackError);
            locationSpan.textContent = `深圳市 (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        }
    }
}

// 打开模态框
function openModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
}

// 关闭模态框
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    if (modalId === 'addModal') {
        document.getElementById('addForm').reset();
        resetStarRating();
        selectedLatLng = null;
    }
}

// 评分星星交互
function setupStarRating(containerId, inputId) {
    const container = document.getElementById(containerId);
    const stars = container.querySelectorAll('i');
    const input = document.getElementById(inputId);
    
    stars.forEach((star, index) => {
        star.addEventListener('click', function() {
            const rating = parseInt(this.dataset.rating);
            input.value = rating;
            updateStars(container, rating);
        });
        
        star.addEventListener('mouseenter', function() {
            const rating = parseInt(this.dataset.rating);
            updateStars(container, rating);
        });
        
        star.addEventListener('mouseleave', function() {
            const rating = parseInt(input.value) || 0;
            updateStars(container, rating);
        });
    });
}

// 更新星星显示
function updateStars(container, rating) {
    const stars = container.querySelectorAll('i');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.add('active');
        } else {
            star.classList.remove('active');
        }
    });
}

// 重置星星评分
function resetStarRating() {
    updateStars(document.getElementById('starRating'), 0);
    document.getElementById('rating').value = 0;
}

// 设置星星评分
function setStarRating(containerId, rating) {
    updateStars(document.getElementById(containerId), rating);
}

// 从 localStorage 加载足迹数据
function loadFootprints() {
    const saved = localStorage.getItem('shenzhenFootprints');
    if (saved) {
        footprints = JSON.parse(saved);
        renderFootprints();
        addMarkersToMap();
        updateStats();
    }
}

// 保存足迹到 localStorage
function saveFootprints() {
    localStorage.setItem('shenzhenFootprints', JSON.stringify(footprints));
}

// 添加足迹
function addFootprint(name, rating, comment) {
    const footprint = {
        id: Date.now(),
        name: name,
        lat: selectedLatLng.lat,
        lng: selectedLatLng.lng,
        rating: rating,
        comment: comment,
        date: new Date().toISOString()
    };
    
    footprints.unshift(footprint);
    saveFootprints();
    renderFootprints();
    addMarker(footprint);
    updateStats();
    closeModal('addModal');
}

// 编辑足迹
function editFootprint(id, name, rating, comment) {
    const index = footprints.findIndex(f => f.id === id);
    if (index !== -1) {
        footprints[index] = {
            ...footprints[index],
            name: name,
            rating: rating,
            comment: comment,
            date: new Date().toISOString()
        };
        
        saveFootprints();
        renderFootprints();
        removeMarker(id);
        addMarker(footprints[index]);
        updateStats();
        closeModal('editModal');
    }
}

// 删除足迹
function deleteFootprint(id) {
    if (confirm('确定要删除这个足迹吗？')) {
        footprints = footprints.filter(f => f.id !== id);
        saveFootprints();
        renderFootprints();
        removeMarker(id);
        updateStats();
    }
}

// 渲染足迹列表
function renderFootprints() {
    const listContainer = document.getElementById('footprintsList');
    
    if (footprints.length === 0) {
        listContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-map-pin"></i>
                <p>还没有足迹</p>
                <p>点击地图添加你的第一个足迹吧！</p>
            </div>
        `;
        return;
    }
    
    listContainer.innerHTML = footprints.map(footprint => {
        const isPath = footprint.type === 'path';
        const icon = isPath ? 'fa-route' : 'fa-map-marker-alt';
        const pathInfo = isPath ? `<div class="path-info"><i class="fas fa-dot-circle"></i> ${footprint.points.length} 个路径点</div>` : '';
        
        return `
        <div class="footprint-item ${isPath ? 'path-footprint' : ''}" onclick="focusFootprint(${footprint.id})">
            <div class="footprint-header">
                <span class="footprint-name">
                    <i class="fas ${icon}"></i> ${footprint.name}
                </span>
                <span class="footprint-date">${formatDate(footprint.date)}</span>
            </div>
            ${!isPath ? `<div class="footprint-rating">
                ${generateStars(footprint.rating)}
            </div>` : ''}
            ${footprint.comment ? `<div class="footprint-comment">${footprint.comment}</div>` : ''}
            ${pathInfo}
            <div class="footprint-actions">
                ${!isPath ? `<button class="btn btn-primary" onclick="event.stopPropagation(); openEditModal(${footprint.id})">
                    <i class="fas fa-edit"></i> 编辑
                </button>` : ''}
                <button class="btn btn-danger" onclick="event.stopPropagation(); deleteFootprint(${footprint.id})">
                    <i class="fas fa-trash"></i> 删除
                </button>
            </div>
        </div>
        `;
    }).join('');
}

// 生成星星 HTML
function generateStars(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            stars += '<i class="fas fa-star"></i>';
        } else {
            stars += '<i class="far fa-star"></i>';
        }
    }
    return stars;
}

// 格式化日期
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// 在地图上添加标记
function addMarker(footprint) {
    if (footprint.type === 'path') {
        // 路径类型：绘制路径线
        if (footprint.points && footprint.points.length >= 2) {
            const latlngs = footprint.points.map(point => [point.lat, point.lng]);
            const pathLine = L.polyline(latlngs, {
                color: '#28a745',
                weight: 4,
                opacity: 0.8,
                dashArray: '10, 5',
                lineCap: 'round'
            }).addTo(map);
            
            // 添加路径标记
            footprint.points.forEach((point, index) => {
                const marker = L.marker([point.lat, point.lng], {
                    icon: L.divIcon({
                        className: 'path-marker',
                        html: `<div style="
                            background: #28a745; 
                            color: white; 
                            width: 25px; 
                            height: 25px; 
                            border-radius: 50%; 
                            border: 2px solid white; 
                            display: flex; 
                            align-items: center; 
                            justify-content: center; 
                            font-weight: bold; 
                            box-shadow: 0 1px 4px rgba(0,0,0,0.2);
                            font-size: 10px;
                        ">${index + 1}</div>`,
                        iconSize: [29, 29],
                        iconAnchor: [14.5, 14.5]
                    })
                }).addTo(map);
                
                const popupContent = `
                    <div style="font-family: 'Segoe UI', sans-serif;">
                        <h3 style="color: #28a745; margin-bottom: 5px;">${footprint.name} - 点${index + 1}</h3>
                        <div style="font-size: 0.85em; color: #666; margin-bottom: 5px;">
                            坐标: ${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}
                        </div>
                        <div style="font-size: 0.85em; color: #999; margin-top: 5px;">
                            ${formatDate(footprint.date)}
                        </div>
                    </div>
                `;
                
                marker.bindPopup(popupContent, { className: 'custom-popup' });
                markers.push({ id: footprint.id, marker: marker, type: 'path' });
            });
            
            markers.push({ id: footprint.id, marker: pathLine, type: 'path-line' });
        }
    } else {
        // 普通足迹类型
        const marker = L.marker([footprint.lat, footprint.lng]).addTo(map);
        
        const popupContent = `
            <div style="font-family: 'Segoe UI', sans-serif;">
                <h3 style="color: #667eea; margin-bottom: 8px;">${footprint.name}</h3>
                <div class="popup-rating">${generateStars(footprint.rating)}</div>
                ${footprint.comment ? `<div class="popup-comment">${footprint.comment}</div>` : ''}
                <div style="font-size: 0.85em; color: #999; margin-top: 8px;">
                    ${formatDate(footprint.date)}
                </div>
                <button class="delete-btn" onclick="deleteFootprint(${footprint.id})">
                    <i class="fas fa-trash"></i> 删除
                </button>
            </div>
        `;
        
        marker.bindPopup(popupContent, { className: 'custom-popup' });
        markers.push({ id: footprint.id, marker: marker });
    }
}

// 添加所有标记到地图
function addMarkersToMap() {
    footprints.forEach(footprint => addMarker(footprint));
}

// 移除标记
function removeMarker(id) {
    // 移除所有与该足迹相关的标记（包括路径线和路径点）
    const markersToRemove = markers.filter(m => m.id === id);
    markersToRemove.forEach(markerObj => {
        map.removeLayer(markerObj.marker);
    });
    
    // 从标记数组中移除
    markers = markers.filter(m => m.id !== id);
}

// 聚焦到足迹
function focusFootprint(id) {
    const footprint = footprints.find(f => f.id === id);
    if (footprint) {
        if (footprint.type === 'path') {
            // 路径类型：显示整个路径
            if (footprint.points && footprint.points.length > 0) {
                const bounds = L.latLngBounds(footprint.points.map(p => [p.lat, p.lng]));
                map.fitBounds(bounds, { padding: [20, 20] });
            }
        } else {
            // 普通足迹：定位到单个点
            map.setView([footprint.lat, footprint.lng], 15);
            const markerObj = markers.find(m => m.id === id);
            if (markerObj) {
                markerObj.marker.openPopup();
            }
        }
    }
}

// 更新统计信息
function updateStats() {
    const total = footprints.length;
    const avgRating = total > 0 
        ? (footprints.reduce((sum, f) => sum + f.rating, 0) / total).toFixed(1)
        : 0;
    
    document.getElementById('totalFootprints').textContent = total;
    document.getElementById('avgRating').textContent = avgRating;
}

// 打开编辑模态框
function openEditModal(id) {
    const footprint = footprints.find(f => f.id === id);
    if (footprint) {
        document.getElementById('editLocationName').value = footprint.name;
        document.getElementById('editRating').value = footprint.rating;
        document.getElementById('editComment').value = footprint.comment || '';
        document.getElementById('editId').value = id;
        
        setStarRating('editStarRating', footprint.rating);
        openModal('editModal');
    }
}

// 表单提交处理
document.getElementById('addForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const name = document.getElementById('locationName').value.trim();
    const rating = parseInt(document.getElementById('rating').value);
    const comment = document.getElementById('comment').value.trim();
    
    if (rating === 0) {
        alert('请选择评分！');
        return;
    }
    
    addFootprint(name, rating, comment);
});

document.getElementById('editForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const id = parseInt(document.getElementById('editId').value);
    const name = document.getElementById('editLocationName').value.trim();
    const rating = parseInt(document.getElementById('editRating').value);
    const comment = document.getElementById('editComment').value.trim();
    
    if (rating === 0) {
        alert('请选择评分！');
        return;
    }
    
    editFootprint(id, name, rating, comment);
});

// 点击模态框外部关闭
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
}

// 路径规划功能
function togglePathMode() {
    isPathMode = !isPathMode;
    const pathBtn = document.getElementById('pathModeBtn');
    const pathStatus = document.getElementById('pathStatus');
    const pathActions = document.getElementById('pathActions');
    const pathPointsList = document.getElementById('pathPointsList');
    
    if (isPathMode) {
        // 进入路径规划模式
        pathBtn.innerHTML = '<i class="fas fa-times"></i> 退出路径规划';
        pathBtn.classList.remove('btn-path');
        pathBtn.classList.add('btn-danger');
        
        document.querySelector('.path-text').textContent = '路径规划模式：点击地图添加路径点';
        pathActions.style.display = 'flex';
        pathPointsList.style.display = 'block';
        
        // 清除之前的路径
        clearPath();
    } else {
        // 退出路径规划模式
        pathBtn.innerHTML = '<i class="fas fa-route"></i> 路径规划';
        pathBtn.classList.remove('btn-danger');
        pathBtn.classList.add('btn-path');
        
        document.querySelector('.path-text').textContent = '点击"路径规划"开始规划路线';
        pathActions.style.display = 'none';
        pathPointsList.style.display = 'none';
        
        // 清除路径
        clearPath();
    }
}

// 添加路径点
function addPathPoint(latlng) {
    const pointName = `路径点 ${pathPoints.length + 1}`;
    
    // 添加到路径点列表
    pathPoints.push({
        lat: latlng.lat,
        lng: latlng.lng,
        name: pointName
    });
    
    // 更新UI
    updatePathPointsList();
    
    // 添加路径标记
    addPathMarker(latlng, pathPoints.length);
    
    // 如果至少有两个点，绘制路径线
    if (pathPoints.length >= 2) {
        drawPathLine();
    }
    
    // 更新状态
    document.querySelector('.path-text').textContent = 
        `已添加 ${pathPoints.length} 个路径点，继续点击添加或点击"确认路径"完成`;
}

// 更新路径点列表显示
function updatePathPointsList() {
    const container = document.getElementById('pointsContainer');
    
    if (pathPoints.length === 0) {
        container.innerHTML = `
            <div class="empty-path">
                <i class="fas fa-map-marker-alt"></i>
                <p>点击地图添加路径点</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = pathPoints.map((point, index) => `
        <div class="path-point-item">
            <div class="point-number">${index + 1}</div>
            <div class="point-info">
                <div class="point-name">${point.name}</div>
                <div class="point-coords">${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}</div>
            </div>
        </div>
    `).join('');
}

// 添加路径标记
function addPathMarker(latlng, number) {
    const marker = L.marker(latlng, {
        icon: L.divIcon({
            className: 'path-marker',
            html: `<div style="
                background: #28a745; 
                color: white; 
                width: 30px; 
                height: 30px; 
                border-radius: 50%; 
                border: 3px solid white; 
                display: flex; 
                align-items: center; 
                justify-content: center; 
                font-weight: bold; 
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                font-size: 12px;
            ">${number}</div>`,
            iconSize: [36, 36],
            iconAnchor: [18, 18]
        })
    }).addTo(map);
    
    pathMarkers.push(marker);
}

// 绘制路径线
function drawPathLine() {
    // 移除之前的路径线
    if (pathLine) {
        map.removeLayer(pathLine);
    }
    
    // 创建路径线
    const latlngs = pathPoints.map(point => [point.lat, point.lng]);
    pathLine = L.polyline(latlngs, {
        color: '#28a745',
        weight: 4,
        opacity: 0.8,
        dashArray: '10, 5',
        lineCap: 'round'
    }).addTo(map);
}

// 确认路径
function confirmPath() {
    if (pathPoints.length < 2) {
        alert('至少需要添加2个路径点才能创建路径！');
        return;
    }
    
    // 保存路径到足迹
    const pathName = prompt('请输入路径名称：', `我的路径 ${new Date().toLocaleDateString()}`);
    if (!pathName) return;
    
    // 创建路径足迹
    const pathFootprint = {
        id: Date.now(),
        name: pathName,
        type: 'path',
        points: [...pathPoints],
        rating: 0,
        comment: '这是一条自定义路径',
        date: new Date().toISOString()
    };
    
    footprints.unshift(pathFootprint);
    saveFootprints();
    renderFootprints();
    
    // 退出路径规划模式
    togglePathMode();
    
    alert(`路径"${pathName}"已保存！`);
}

// 清除路径
function clearPath() {
    // 清除路径点
    pathPoints = [];
    
    // 清除路径线
    if (pathLine) {
        map.removeLayer(pathLine);
        pathLine = null;
    }
    
    // 清除路径标记
    pathMarkers.forEach(marker => map.removeLayer(marker));
    pathMarkers = [];
    
    // 更新UI
    updatePathPointsList();
    document.querySelector('.path-text').textContent = '路径规划模式：点击地图添加路径点';
}

// 工具栏功能

// 地图缩放控制
function zoomIn() {
    map.zoomIn();
}

function zoomOut() {
    map.zoomOut();
}

function resetView() {
    map.setView([22.5431, 114.0579], 12);
}

// 全屏功能
function toggleFullscreen() {
    const mapContainer = document.getElementById('map');
    if (!document.fullscreenElement) {
        if (mapContainer.requestFullscreen) {
            mapContainer.requestFullscreen();
        } else if (mapContainer.webkitRequestFullscreen) {
            mapContainer.webkitRequestFullscreen();
        } else if (mapContainer.msRequestFullscreen) {
            mapContainer.msRequestFullscreen();
        }
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
        }
    }
}

// 地图样式切换
let currentTileLayer = null;

function changeMapStyle(style) {
    if (currentTileLayer) {
        map.removeLayer(currentTileLayer);
    }
    
    let newTileLayer;
    
    switch (style) {
        case 'gaode':
            newTileLayer = L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
                attribution: '&copy; 高德地图',
                maxZoom: 18,
                subdomains: ['1', '2', '3', '4']
            });
            break;
        case 'tencent':
            newTileLayer = L.tileLayer('https://rt{s}.map.gtimg.com/realtimerender?z={z}&x={x}&y={y}&type=vector&style=0', {
                attribution: '&copy; 腾讯地图',
                maxZoom: 18,
                subdomains: ['0', '1', '2']
            });
            break;
        case 'satellite':
            newTileLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                attribution: '&copy; Esri, DigitalGlobe, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community',
                maxZoom: 18
            });
            break;
        default: // osm
            newTileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap contributors',
                maxZoom: 18,
                subdomains: ['a', 'b', 'c']
            });
            break;
    }
    
    newTileLayer.addTo(map);
    currentTileLayer = newTileLayer;
}

// 网格显示控制
let gridLayer = null;

function toggleGrid() {
    if (gridLayer) {
        map.removeLayer(gridLayer);
        gridLayer = null;
    } else {
        // 创建网格图层
        gridLayer = L.gridLayer({
            tileSize: 256,
            opacity: 0.3
        }).addTo(map);
        
        // 添加网格线
        const gridStyle = document.createElement('style');
        gridStyle.textContent = `
            .leaflet-tile {
                border: 1px solid rgba(0,0,0,0.1) !important;
            }
        `;
        document.head.appendChild(gridStyle);
    }
}

// 数据导出功能
function exportData() {
    if (footprints.length === 0) {
        alert('没有足迹数据可以导出！');
        return;
    }
    
    const data = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        footprints: footprints
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `深圳足迹数据_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    alert('数据导出成功！');
}

// 数据导入功能
function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.footprints && Array.isArray(data.footprints)) {
                    if (confirm('导入数据将覆盖当前所有足迹，确定继续吗？')) {
                        footprints = data.footprints;
                        saveFootprints();
                        
                        // 清除旧标记
                        markers.forEach(markerObj => map.removeLayer(markerObj.marker));
                        markers = [];
                        
                        // 重新渲染
                        renderFootprints();
                        addMarkersToMap();
                        updateStats();
                        
                        alert('数据导入成功！');
                    }
                } else {
                    alert('导入文件格式不正确！');
                }
            } catch (error) {
                alert('文件读取失败：' + error.message);
            }
        };
        
        reader.readAsText(file);
    };
    
    input.click();
}

// 清除所有数据
function clearAllData() {
    if (confirm('确定要清除所有足迹数据吗？此操作不可撤销！')) {
        footprints = [];
        saveFootprints();
        
        // 清除所有标记
        markers.forEach(markerObj => map.removeLayer(markerObj.marker));
        markers = [];
        
        renderFootprints();
        updateStats();
        
        alert('所有数据已清除！');
    }
}

// 路径规划工具栏控制
function togglePathToolbar() {
    const pathToolbar = document.getElementById('pathToolbar');
    const isVisible = pathToolbar.style.display !== 'none';
    
    if (isVisible) {
        // 隐藏路径工具栏
        pathToolbar.style.display = 'none';
        isPathMode = false;
        clearPath();
    } else {
        // 显示路径工具栏
        pathToolbar.style.display = 'block';
        isPathMode = true;
        clearPath();
    }
}

// 退出路径模式
function exitPathMode() {
    togglePathToolbar();
}

// 初始化应用
document.addEventListener('DOMContentLoaded', function() {
    initMap();
    setupStarRating('starRating', 'rating');
    setupStarRating('editStarRating', 'editRating');
    loadFootprints();
    
    // 绑定路径规划事件
    document.getElementById('pathModeBtn').addEventListener('click', togglePathToolbar);
    document.getElementById('confirmPathBtn').addEventListener('click', confirmPath);
    document.getElementById('clearPathBtn').addEventListener('click', clearPath);
    document.getElementById('exitPathModeBtn').addEventListener('click', exitPathMode);
    
    // 绑定工具栏事件
    document.getElementById('zoomInBtn').addEventListener('click', zoomIn);
    document.getElementById('zoomOutBtn').addEventListener('click', zoomOut);
    document.getElementById('resetViewBtn').addEventListener('click', resetView);
    document.getElementById('fullscreenBtn').addEventListener('click', toggleFullscreen);
    document.getElementById('toggleGridBtn').addEventListener('click', toggleGrid);
    document.getElementById('exportBtn').addEventListener('click', exportData);
    document.getElementById('importBtn').addEventListener('click', importData);
    document.getElementById('clearAllBtn').addEventListener('click', clearAllData);
    
    // 地图样式切换
    document.getElementById('mapStyleSelect').addEventListener('change', function(e) {
        changeMapStyle(e.target.value);
    });
    
    // 初始化地图样式
    changeMapStyle('gaode');
    
    // 全屏状态监听
    document.addEventListener('fullscreenchange', function() {
        const fullscreenBtn = document.getElementById('fullscreenBtn');
        if (document.fullscreenElement) {
            fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i>';
            fullscreenBtn.title = '退出全屏';
        } else {
            fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
            fullscreenBtn.title = '全屏';
        }
    });
});
