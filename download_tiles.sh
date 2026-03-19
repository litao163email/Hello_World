#!/bin/bash

# 深圳地区坐标范围
LAT_MIN=22.40
LAT_MAX=22.85
LON_MIN=113.75
LON_MAX=114.65

# 缩放级别 (8-14 覆盖市区主要区域，15-16 较详细)
ZOOM_MIN=8
ZOOM_MAX=14

TILES_DIR="/Users/litao/Downloads/20260319100122/frontend/public/tiles/gaode"

# 将经纬度转换为瓦片编号
function lat_lon_to_tile() {
    local lat=$1
    local lon=$2
    local zoom=$3
    
    local lat_rad=$(echo "scale=10; $lat * 3.141592653589793 / 180" | bc)
    local n=$(echo "scale=0; 2 ^ $zoom" | bc)
    local tile_x=$(echo "scale=0; ($lon + 180) / 360 * $n" | bc -l | awk '{print int($1+0.5)}')
    local tile_y=$(echo "scale=10; (1 - lnor(tan($lat_rad) + 1/cos($lat_rad)) / 3.141592653589793) / 2 * $n" | bc -l | awk '{print int($1+0.5)}')
    
    echo "$tile_x $tile_y"
}

# 下载单个瓦片
function download_tile() {
    local zoom=$1
    local x=$2
    local y=$3
    local url=$4
    local filepath=$5
    
    if [ -f "$filepath" ]; then
        return 0
    fi
    
    mkdir -p "$(dirname "$filepath")"
    curl -s -o "$filepath" --create-dirs "$url" &
}

echo "开始下载深圳地区地图瓦片..."
echo "范围: 纬度 $LAT_MIN-$LAT_MAX, 经度 $LON_MIN-$LON_MAX"
echo "缩放级别: $ZOOM_MIN-$ZOOM_MAX"

for zoom in $(seq $ZOOM_MIN $ZOOM_MAX); do
    echo "=== 下载缩放级别 $zoom ==="
    
    # 计算该缩放级别下的瓦片范围
    min_tile=$(lat_lon_to_tile $LAT_MIN $LON_MIN $zoom)
    max_tile=$(lat_lon_to_tile $LAT_MAX $LON_MAX $zoom)
    
    tile_x_min=$(echo $min_tile | awk '{print $1}')
    tile_y_min=$(echo $min_tile | awk '{print $2}')
    tile_x_max=$(echo $max_tile | awk '{print $1}')
    tile_y_max=$(echo $max_tile | awk '{print $2}')
    
    echo "瓦片范围: X $tile_x_min-$tile_x_max, Y $tile_y_min-$tile_y_max"
    
    count=0
    total=$(( (tile_x_max - tile_x_min + 1) * (tile_y_max - tile_y_min + 1) ))
    
    for x in $(seq $tile_x_min $tile_x_max); do
        for y in $(seq $tile_y_min $tile_y_max); do
            # 高德地图瓦片URL (Web端)
            url="https://webrd0${x: -1}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=$x&y=$y&z=$zoom"
            filepath="$TILES_DIR/$zoom/$x/$y.png"
            
            download_tile $zoom $x $y "$url" "$filepath"
            
            count=$((count + 1))
            
            # 每10个瓦片显示进度
            if [ $((count % 20)) -eq 0 ]; then
                echo "进度: $count / $total"
            fi
        done
    done
    
    # 等待当前级别所有下载完成
    wait
    echo "级别 $zoom 完成"
done

echo "=== 所有瓦片下载完成 ==="
echo "瓦片保存在: $TILES_DIR"
