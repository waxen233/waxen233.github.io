# 本地音乐

把 **mp3 / flac / m4a** 直接放在这个目录下（不要放子目录），然后运行：

```
python tools/make-music-manifest.py
```

脚本会：

1. 用 ffprobe 读每首歌的「标题 / 艺术家」标签；
2. 用 ffmpeg 把内嵌的专辑封面抽到 `covers/`；
3. 生成 `list.json`，站内播放器（`/js/player.js`）按这个清单播放。

文件名建议写成 `歌手 - 歌名.mp3`：没有标签时会从文件名里猜。

没有封面的歌不会报错，播放器会用唱片默认样式兜底。
