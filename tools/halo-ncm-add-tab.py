#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
给 Halo 插件 plugin-ncm 的网抑云页面注入「waxen的歌单」入口脚本。

做三件事：
  1. 在服务器上找到 plugin-ncm-*.jar
  2. 备份原 jar，把 <script> 标签插进 jar 内 folia/index.html 的 </body> 前
  3. 提示重启 Halo（脚本不自动重启，避免动到正在跑的服务）

用法：
  python3 halo-ncm-add-tab.py                # 自动找 jar 并打补丁
  python3 halo-ncm-add-tab.py /path/to.jar   # 指定 jar
  python3 halo-ncm-add-tab.py --restore      # 还原最近一次备份
  python3 halo-ncm-add-tab.py --status       # 看补丁状态
"""
import glob
import os
import shutil
import sys
import time
import zipfile

SCRIPT_URL = 'https://waxen233.top/js/halo-waxen-playlists.js?v=2'
MARK = 'halo-waxen-playlists.js'
ENTRY = 'folia/index.html'
TAG = '<script defer src="%s"></script>' % SCRIPT_URL

SEARCH = [
    '/root/.halo2/plugins/plugin-ncm-*.jar',
    '/opt/halo/plugins/plugin-ncm-*.jar',
    '/srv/halo/plugins/plugin-ncm-*.jar',
    os.path.expanduser('~/.halo2/plugins/plugin-ncm-*.jar'),
    '/.halo2/plugins/plugin-ncm-*.jar',
]


def find_jars():
    hits = []
    for pat in SEARCH:
        hits += glob.glob(pat)
    if not hits:
        for root in ('/root', '/opt', '/srv', '/home', '/data', '/halo'):
            if not os.path.isdir(root):
                continue
            for dp, dn, fn in os.walk(root):
                if dp.count(os.sep) - root.count(os.sep) > 5:
                    dn[:] = []
                    continue
                for f in fn:
                    if f.startswith('plugin-ncm-') and f.endswith('.jar'):
                        hits.append(os.path.join(dp, f))
    return sorted(set(hits))


def read_jar(jar):
    with zipfile.ZipFile(jar) as z:
        return [(i, z.read(i.filename)) for i in z.infolist()]


def write_jar(jar, items):
    tmp = jar + '.new'
    with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as zo:
        for info, data in items:
            zo.writestr(info, data)
    shutil.copy2(jar, jar + '.bak-' + time.strftime('%Y%m%d-%H%M%S'))
    os.replace(tmp, jar)


def patch(jar):
    try:
        items = read_jar(jar)
    except zipfile.BadZipFile:
        print(' [!] 不是有效的 jar：%s' % jar)
        return False
    names = [i.filename for i, _ in items]
    if ENTRY not in names:
        print(' [!] 包里没有 %s，可能插件版本不对：%s' % (ENTRY, jar))
        return False
    changed = False
    out = []
    for info, data in items:
        if info.filename == ENTRY:
            html = data.decode('utf-8')
            if MARK in html:
                if SCRIPT_URL in html:
                    print('  已经打过补丁且版本相同，跳过：%s' % jar)
                    return False
                # 已打过旧版本：只把 script 的 src 换成新版本
                import re
                new_html, n = re.subn(
                    r'https://waxen233\.top/js/halo-waxen-playlists\.js\?v=\d+',
                    SCRIPT_URL, html)
                if n == 0:
                    print(' [!] 找到了旧补丁但替换不了版本号：%s' % jar)
                    return False
                data = new_html.encode('utf-8')
                changed = True
                out.append((info, data))
                continue
            if '</body>' in html:
                html = html.replace('</body>', TAG + '\n</body>', 1)
            elif '__NCM_FOLIA_HEAD__' in html:
                html = html.replace('__NCM_FOLIA_HEAD__', '__NCM_FOLIA_HEAD__\n' + TAG, 1)
            else:
                print(' [!] %s 里找不到注入点（</body> 或 __NCM_FOLIA_HEAD__）' % ENTRY)
                return False
            data = html.encode('utf-8')
            changed = True
        out.append((info, data))
    if not changed:
        return False
    write_jar(jar, out)
    print('  [OK] 已打补丁：%s（原包已备份为 *.bak-时间戳）' % jar)
    return True


def status(jar):
    try:
        items = read_jar(jar)
    except zipfile.BadZipFile:
        print(' [!] 无效 jar：%s' % jar)
        return
    for info, data in items:
        if info.filename == ENTRY:
            html = data.decode('utf-8', 'ignore')
            print('  %s : %s' % (jar, '已注入' if MARK in html else '未注入'))
            return


def restore(jar):
    baks = sorted(glob.glob(jar + '.bak-*'))
    if not baks:
        print(' [!] 没找到备份：%s.bak-*' % jar)
        return
    shutil.copy2(baks[-1], jar)
    print('  [OK] 已从 %s 还原' % baks[-1])


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    mode = 'patch'
    if '--restore' in sys.argv:
        mode = 'restore'
    if '--status' in sys.argv:
        mode = 'status'

    jars = args if args else find_jars()
    if not jars:
        print('没找到 plugin-ncm-*.jar。请手动指定： python3 %s /路径/plugin-ncm-x.y.z.jar' % sys.argv[0])
        return 1

    for jar in jars:
        print('== %s' % jar)
        if mode == 'status':
            status(jar)
        elif mode == 'restore':
            restore(jar)
        else:
            patch(jar)

    if mode == 'patch':
        print('')
        print('接下来重启 Halo 让插件重新加载（二选一，按你的部署方式）：')
        print('  systemctl restart halo        # 如果是 systemd 服务')
        print('  docker restart halo           # 如果是 docker 容器（名字以 docker ps 为准）')
        print('重启后打开 https://halo.waxen233.top/music，顶部应该多一个「waxen的歌单」。')
        print('出问题想退回： python3 %s --restore' % sys.argv[0])
    return 0


if __name__ == '__main__':
    sys.exit(main())
