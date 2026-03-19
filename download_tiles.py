#!/usr/bin/env python3
import os
import math
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed

# 深圳地区坐标范围 - 扩大一些以确保覆盖
LAT_MIN = 22.38
LAT_MAX = 22.90
LON_MIN = 113.72
LON_MAX = 114.70

# 缩放级别
ZOOM_MIN = 10
ZOOM_MAX = 15

TILES_DIR = "/Users/litao/Downloads/20260319100122/frontend/public/tiles/gaode"

def lat_lon_to_tile(lat, lon, zoom):
    """将经纬度转换为瓦片编号"""
    lat_rad = math.radians(lat)
    n = 2 ** zoom
    tile_x = int((lon + 180.0) / 360.0 * n)
    tile_y = int((1.0 - math.log(math.tan(lat_rad) + 1 / math.cos(lat_rad)) / math.pi) / 2.0 * n)
    return tile_x, tile_y

def get_tile_url(zoom, x, y):
    """获取高德地图瓦片URL"""
    subdomains = ['1', '2', '3', '4']
    subdomain = str(x % 4 + 1)
    return f"https://webrd0{subdomain}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={zoom}"

def download_tile(zoom, x, y):
    """下载单个瓦片"""
    url = get_tile_url(zoom, x, y)
    filepath = os.path.join(TILES_DIR, str(zoom), str(x), f"{y}.png")
    
    if os.path.exists(filepath):
        return True
    
    try:
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        # 禁用 SSL 证书验证
        import ssl
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=15, context=ctx) as response:
            with open(filepath, 'wb') as f:
                f.write(response.read())
        return True
    except Exception as e:
        return False

def main():
    print(f"开始下载深圳地区地图瓦片...")
    print(f"范围: 纬度 {LAT_MIN}-{LAT_MAX}, 经度 {LON_MIN}-{LON_MAX}")
    print(f"缩放级别: {ZOOM_MIN}-{ZOOM_MAX}")
    
    all_tasks = []
    for zoom in range(ZOOM_MIN, ZOOM_MAX + 1):
        tile_x_min, tile_y_min = lat_lon_to_tile(LAT_MAX, LON_MIN, zoom)  # 纬度最大值对应Y最小值
        tile_x_max, tile_y_max = lat_lon_to_tile(LAT_MIN, LON_MAX, zoom)  # 纬度最小值对应Y最大值
        
        print(f"级别 {zoom}: X {tile_x_min}-{tile_x_max}, Y {tile_y_min}-{tile_y_max}")
        
        for x in range(tile_x_min, tile_x_max + 1):
            for y in range(tile_y_min, tile_y_max + 1):
                all_tasks.append((zoom, x, y))
    
    print(f"总共需要下载 {len(all_tasks)} 个瓦片")
    
    # 使用多线程下载
    completed = 0
    failed = 0
    with ThreadPoolExecutor(max_workers=20) as executor:
        futures = {executor.submit(download_tile, z, x, y): (z, x, y) for z, x, y in all_tasks}
        
        for future in as_completed(futures):
            result = future.result()
            completed += 1
            if not result:
                failed += 1
            if completed % 100 == 0:
                print(f"进度: {completed}/{len(futures)}, 失败: {failed}")
    
    print(f"下载完成! 成功: {completed - failed}, 失败: {failed}")

if __name__ == "__main__":
    main()
