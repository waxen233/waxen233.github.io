/* 星音回廊 — 全屏战斗重构版（大武器实体动画 / 80%+近战怪潮 / 硬核磁铁 / 全武装遗器 Lv.5 质变 / 中央幕间商店 / 三档 BGM / LIVE 战报） */
(function () {
  'use strict'

  /* =========================================================================
     BGM 配置文件接口（后续可直接填入本地 MP3/OGG 路径，或通过 window.STAR_CORRIDOR_BGM 覆盖）
     留空时自动启用内置 Web Audio 舒缓钢琴/8-bit摇滚/厚重Boss三档纯音乐合成器
     ========================================================================= */
  var BGM_CONFIG = {
    fadeSeconds: 0.75,
    tracks: {
      lobby: {
        // 示例: '/music/play-bgm-haruhikage-piano.mp3'
        url: '',
        volume: 0.65,
        label: '主界面 / 幕间商店（舒缓钢琴 / 八音盒）'
      },
      battle: {
        // 示例: '/music/play-bgm-battle-rock.mp3'
        url: '',
        volume: 0.60,
        label: '普通战斗（快节奏摇滚 / 8-bit 变奏）'
      },
      boss: {
        // 示例: '/music/play-bgm-boss-intense.mp3'
        url: '',
        volume: 0.68,
        label: 'Boss 战 / 无尽模式（厚重紧凑纯音乐）'
      }
    }
  }
  if (window.STAR_CORRIDOR_BGM && window.STAR_CORRIDOR_BGM.tracks) {
    ['lobby', 'battle', 'boss'].forEach(function (k) {
      if (window.STAR_CORRIDOR_BGM.tracks[k]) {
        BGM_CONFIG.tracks[k] = Object.assign({}, BGM_CONFIG.tracks[k], window.STAR_CORRIDOR_BGM.tracks[k])
      }
    })
  }

  var RANK_API = 'https://halo.waxen233.top/rank-api'
  var BEST_KEY = 'waxen-anon-quest-best-v2'
  var SAVE_KEY = 'waxen-anon-quest-save-v2-full'
  var SAVE_VERSION = 2
  var UNLOCK_KEY = 'waxen-anon-quest-mygo-unlocked'
  var MUTE_KEY = 'waxen-anon-quest-mute'
  var BGM_VOL_KEY = 'waxen-anon-quest-bgm-vol'
  var SFX_VOL_KEY = 'waxen-anon-quest-sfx-vol'
  var NAME_KEY = 'waxen-anon-quest-name'
  var MAX_PARTICLES = 90
  var MAX_SPARKS = 60

  var OUTER_PAD = 260
  var PLAY_W = 1660
  var PLAY_H = 1020
  var WORLD_W = PLAY_W + OUTER_PAD * 2
  var WORLD_H = PLAY_H + OUTER_PAD * 2
  var PLAY_MIN_X = OUTER_PAD
  var PLAY_MAX_X = OUTER_PAD + PLAY_W
  var PLAY_MIN_Y = OUTER_PAD
  var PLAY_MAX_Y = OUTER_PAD + PLAY_H
  var CENTER_X = WORLD_W * 0.5
  var CENTER_Y = WORLD_H * 0.5
  var ULT_CIRC = 238.76
  var MAX_RELIC_SLOTS = 6
  var MAX_WEAPON_LV = 5

  /* ---- 三位角色配置（保持射程差异，不改无限射程） ---- */
  var CHARS = {
    anon: {
      id: 'anon', name: '千早爱音', title: '星光大剑', avatar: '/img/play/chars/anon.webp',
      accent: '#f6a4be', glow: '#ff4fa3', rgb: '246, 164, 190', ultName: '星海安可',
      hp: 100, shield: 0, speed: 248, crit: 0.14, autoRange: 270,
      hairMain: '#f6a4be', hairBack: '#df7d9e', eyeColor: '#4c3040', outfit: '#243154'
    },
    mutsumi: {
      id: 'mutsumi', name: '若叶睦', title: '翡翠长弓', avatar: '/img/play/chars/mutsumi.webp',
      accent: '#74d99f', glow: '#3bff96', rgb: '116, 217, 159', ultName: '静默独奏',
      hp: 85, shield: 0, speed: 274, crit: 0.22, autoRange: 580,
      hairMain: '#86d8a8', hairBack: '#5da97e', eyeColor: '#b59a4a', outfit: '#1e2c36'
    },
    sakiko: {
      id: 'sakiko', name: '丰川祥子', title: '月光权杖', avatar: '/img/play/chars/sakiko.webp',
      accent: '#8ec5ff', glow: '#4ca6ff', rgb: '142, 197, 255', ultName: '月下终章',
      hp: 100, shield: 28, speed: 234, crit: 0.14, autoRange: 400,
      hairMain: '#97c4f7', hairBack: '#6898d4', eyeColor: '#b08b3c', outfit: '#1a2346'
    }
  }

  /* ---- 8 种全武装化独立遗器（Lv.1 ~ Lv.5，满级触发形态质变） ---- */
  var RELICS = [
    {
      id: 'pick_star', category: '环绕近防', rarity: 'rare', color: '#ffe07d',
      name: '星形吉他拨片',
      desc: '高速环绕周身的星形拨片，持续切割贴脸怪并劈碎敌方红弹。',
      lvDesc: [
        '2 枚星形拨片高速绕身切割',
        '增至 3 枚，转速与半径提升',
        '增至 4 枚，伤害与切割范围扩大',
        '增至 5 枚，形成密集近防光刃',
        '【满级质变·星旋结界】6 枚巨型炎星拨片+命中迸发星屑飞刃！'
      ]
    },
    {
      id: 'haruhikage_score', category: '环绕近防', rarity: 'epic', color: '#ffcb6b',
      name: '春日影黑胶唱片',
      desc: '大尺寸金色黑胶唱片外圈巡航，强力击退靠近的近战怪潮。',
      lvDesc: [
        '1 张大型金唱片绕身重击击退',
        '增至 2 张唱片，体积与伤害提升',
        '2 张唱片高速双旋，击退力增强',
        '增至 3 张大唱片，覆盖全周近防',
        '【满级质变·黄金律动盘】4 张双环巨盘并周期震出音浪冲击波！'
      ]
    },
    {
      id: 'reverb_pedal', category: '地面领域', rarity: 'rare', color: '#c48aff',
      name: '混响音浪力场',
      desc: '脚下持续脉动的霓虹音浪力场，对踏入范围的敌人持续造成伤害与减速。',
      lvDesc: [
        '脚下展开 92px 霓虹音浪减速域',
        '力场扩大至 112px，跳伤频率加快',
        '力场扩大至 132px，减速增强',
        '力场扩大至 152px，伤害大幅提高',
        '【满级质变·失真共鸣域】182px 双环重低音领域+周期外扩震波！'
      ]
    },
    {
      id: 'spotlight_rig', category: '地面领域', rarity: 'epic', color: '#ff96d0',
      name: 'LIVE 聚光灯阵',
      desc: '定时锁定敌群密集处投下舞台聚光灯柱，灼烧并减速灯圈内所有敌人。',
      lvDesc: [
        '投下 1 座舞台聚光灯持续灼烧减速',
        '光圈扩大且冷却缩短，灼烧加深',
        '同时投下 2 座聚光灯覆盖怪潮',
        '双灯面积与持续伤害大幅提升',
        '【满级质变·安可主舞台】3 座巨型金粉舞台灯，熄灭时轰然引爆！'
      ]
    },
    {
      id: 'arc_pedal', category: '连锁弹射', rarity: 'rare', color: '#6df2ff',
      name: '过载电弧单块',
      desc: '悬浮电弧效果器自动向附近怪群释放高频电弧，在敌人间连续弹射。',
      lvDesc: [
        '定时释放电弧在 3 名敌人间弹射',
        '冷却加快，弹射增至 4 名敌人',
        '电弧加粗伤害提升，弹射 5 目标',
        '高频放电，弹射 6 目标并附带麻痹',
        '【满级质变·超频雷暴网】双路超粗雷弧同步弹射 9 目标并爆裂！'
      ]
    },
    {
      id: 'amp_turret', category: '连锁弹射', rarity: 'rare', color: '#78d4ff',
      name: 'LIVE 悬浮音箱',
      desc: '独立悬浮音箱僚机自动发射高能音符弹，命中后在怪群中反复弹跳。',
      lvDesc: [
        '1 台悬浮音箱发射 2 次弹跳音符',
        '攻速提升，音符弹跳增至 3 次',
        '部署 2 台音箱，音符弹跳 4 次',
        '双音箱高频连射，弹跳 5 次',
        '【满级质变·立体声回响阵】3 台音箱齐射巨型高音球，终弹裂变双星！'
      ]
    },
    {
      id: 'sakiko_keys', category: '定点轰炸', rarity: 'legendary', color: '#9ed2ff',
      name: '月下天罚落雷',
      desc: '自动锁定怪潮中高威胁目标，从天而降粗壮月光落雷造成范围轰炸。',
      lvDesc: [
        '每轮定点降下 1 道范围月光落雷',
        '每轮连降 2 道落雷，范围扩大',
        '每轮连降 3 道落雷，冷却缩短',
        '每轮连降 4 道高伤雷柱震荡怪群',
        '【满级质变·终末圣咏】6 道交错巨型天罚雷柱并留下灼热符文！'
      ]
    },
    {
      id: 'live_ticket', category: '定点轰炸', rarity: 'legendary', color: '#ff8ec6',
      name: '聚光激光炮台',
      desc: '高空星轨激光锁定敌群，短暂瞄准后轰下高对比粉金贯通光束。',
      lvDesc: [
        '定时锁敌轰下 1 道高能激光束',
        '双联激光齐射，光束更粗更痛',
        '冷却缩短，2 道宽幅光束轰炸',
        '3 道高能激光连续点名怪潮',
        '【满级质变·星海终极光束】4 道巨型粉金星轨炮并触发全屏震荡！'
      ]
    }
  ]

  /* ---- 升级祝福池（含常驻拾取范围与三类回复词条） ---- */
  var BOONS = [
    { id: 'might', name: '强音共鸣', rarity: 'common', desc: '角色普攻、大招与全部武装伤害 +14%' },
    { id: 'haste', name: '疾弦节拍', rarity: 'common', desc: '角色攻速与武装触发频率 +12%' },
    { id: 'agility', name: '轻盈步法', rarity: 'common', desc: '移动速度 +9%，闪避冷却 -10%' },
    { id: 'pickup', name: '引力调音台', rarity: 'common', desc: '金币与星屑拾取范围永久扩大 +38px' },
    { id: 'reach', name: '广域扩音', rarity: 'rare', desc: '武器斩击半径、箭矢数量/穿透与法阵范围 +15%' },
    { id: 'crit', name: '暴击狂想', rarity: 'rare', desc: '暴击率 +10%，暴击伤害 +22%' },
    { id: 'vitality', name: '暖光余韵', rarity: 'common', desc: '最大生命 +18 并立即回复 20 点生命' },
    { id: 'charge', name: '星辉蓄能', rarity: 'common', desc: '大招自然与战斗充能效率 +22%' },
    { id: 'aegis', name: '月影护盾', rarity: 'rare', desc: '立即获得 22 点护盾，且每关开局自动补充 22 点护盾' },
    { id: 'lifesteal', name: '共鸣吸血', rarity: 'rare', desc: '普攻或武装命中时有概率回复 1~2 点生命（0.3秒冷却）' },
    { id: 'vamp', name: '余韵汲取', rarity: 'rare', desc: '每累计击杀 15 名敌人立即回复 5 点生命，且总伤害 +8%' },
    { id: 'regen', name: '舞台应援', rarity: 'common', desc: '战斗中每 5 秒自动回复 3 点生命值' }
  ]

  /* ---- 幕间商店：乐队器材永久属性卡（含必驻拾取范围 + 吸血/回复词条） ---- */
  var GEAR_CARDS = [
    { id: 'gear_pickup', icon: 'pickup', name: '磁吸效果器', stat: 'pickupRange', val: 42, basePrice: 24, tier: 'white', desc: '拾取范围永久 +42px，更轻松吃满金币与星屑' },
    { id: 'gear_dmg', icon: 'might', name: '失真推子单块', stat: 'dmgBonus', val: 0.14, basePrice: 32, tier: 'blue', desc: '全部攻击与武装伤害永久 +14%' },
    { id: 'gear_spd', icon: 'haste', name: '节拍器超频芯', stat: 'atkSpdBonus', val: 0.12, basePrice: 34, tier: 'blue', desc: '攻速与武装触发频率永久 +12%' },
    { id: 'gear_move', icon: 'agility', name: '轻量化舞台靴', stat: 'moveBonus', val: 0.10, basePrice: 26, tier: 'white', desc: '移动速度永久 +10%，闪避冷却 -8%' },
    { id: 'gear_crit', icon: 'crit', name: '镀金琴弦套装', stat: 'critBonus', val: 0.10, basePrice: 38, tier: 'purple', desc: '暴击率永久 +10%，暴击伤害 +18%' },
    { id: 'gear_hp', icon: 'vitality', name: '暖场应援毛巾', stat: 'maxHpBonus', val: 22, basePrice: 28, tier: 'white', desc: '最大生命 +22 并立即回复 22 点生命' },
    { id: 'gear_charge', icon: 'charge', name: '星光监听耳返', stat: 'chargeBonus', val: 0.24, basePrice: 36, tier: 'blue', desc: '大招充能速率永久 +24%' },
    { id: 'gear_lifesteal', icon: 'lifesteal', name: '共鸣吸血弦', stat: 'lifestealBonus', val: 1, basePrice: 38, tier: 'purple', desc: '普攻或武装命中敌人有概率回复 1~2 点生命（0.3s 冷却）' },
    { id: 'gear_killheal', icon: 'vamp', name: '余韵汲取谱', stat: 'killHealBonus', val: 1, basePrice: 34, tier: 'blue', desc: '每累计击杀 15 名敌人立即回复 5 点生命' },
    { id: 'gear_regen', icon: 'regen', name: '舞台应援荧光棒', stat: 'regenBonus', val: 1, basePrice: 30, tier: 'white', desc: '战斗中每 5 秒自动回复 3 点生命值' },
    { id: 'gear_master', icon: 'overdrive', name: 'RiNG 定制调音台', stat: 'allBonus', val: 1, basePrice: 68, tier: 'gold', desc: '全伤 +16%、攻速 +12%、暴击 +8%、拾取范围 +30px' }
  ]

  /* ---- 幕间商店：应急补给品 ---- */
  var SUPPLY_CARDS = [
    { id: 'sup_heal', icon: 'vitality', name: '抹茶救急芭菲', kind: 'heal', val: 40, basePrice: 22, tier: 'white', desc: '立即回复 40 点生命值' },
    { id: 'sup_full', icon: 'vamp', name: '全员庆功便当', kind: 'fullheal', val: 100, basePrice: 44, tier: 'purple', desc: '生命值回满，并额外获得 +10 最大生命' },
    { id: 'sup_shield', icon: 'aegis', name: '星幕临时护盾', kind: 'tempShield', val: 38, basePrice: 26, tier: 'blue', desc: '立即并确保下一关开局拥有 38 点额外护盾' },
    { id: 'sup_ult', icon: 'charge', name: '安可能量饮料', kind: 'fillUlt', val: 100, basePrice: 30, tier: 'blue', desc: '立即将大招能量充至 100%，下一关开场即放' }
  ]

  var RARITY_LABEL = { common: '普通', rare: '稀有', epic: '史诗', legendary: '传说' }
  var TIER_LABEL = { white: '普通', blue: '稀有', purple: '史诗', gold: '传说' }

  /* ---- 10 关基础模板（循序渐进解锁怪种，前期舒缓、80%+ 近战碰撞怪） ---- */
  var STAGE_TEMPLATES = [
    {
      // 第 1 关：仅 2 种基础近战怪（低移速、低血量），熟悉走位、挥剑与拾取
      name: '初登夜台', duration: 32, spawnInterval: 0.92, batchMax: 4, maxAlive: 30, initBatch: 8,
      pool: ['slime', 'slime', 'slime', 'goblin', 'goblin'],
      pillars: [
        { x: CENTER_X - 420, y: CENTER_Y - 220, w: 58, h: 58 },
        { x: CENTER_X + 362, y: CENTER_Y - 220, w: 58, h: 58 },
        { x: CENTER_X - 420, y: CENTER_Y + 162, w: 58, h: 58 },
        { x: CENTER_X + 362, y: CENTER_Y + 162, w: 58, h: 58 }
      ], hazards: 0
    },
    {
      // 第 2 关：加入高速追击型近战怪（夜翼蝙蝠），制造走位拉扯感
      name: '音符回廊', duration: 34, spawnInterval: 0.82, batchMax: 5, maxAlive: 38, initBatch: 10,
      pool: ['slime', 'slime', 'goblin', 'goblin', 'goblin', 'bat', 'bat'],
      pillars: [
        { x: CENTER_X - 460, y: CENTER_Y - 30, w: 60, h: 60 },
        { x: CENTER_X + 400, y: CENTER_Y - 30, w: 60, h: 60 },
        { x: CENTER_X - 30, y: CENTER_Y - 290, w: 60, h: 60 },
        { x: CENTER_X - 30, y: CENTER_Y + 230, w: 60, h: 60 }
      ], hazards: 0
    },
    {
      // 第 3 关：少量混入远程弹幕怪（骨弓）与高血量精英近战怪（重装骑士）
      name: '暗礁石庭', duration: 36, spawnInterval: 0.74, batchMax: 6, maxAlive: 46, initBatch: 10,
      pool: ['slime', 'goblin', 'goblin', 'bat', 'bat', 'knight', 'knight', 'skeleton'],
      pillars: [
        { x: CENTER_X - 500, y: CENTER_Y - 240, w: 56, h: 56 },
        { x: CENTER_X + 444, y: CENTER_Y - 240, w: 56, h: 56 },
        { x: CENTER_X - 500, y: CENTER_Y + 184, w: 56, h: 56 },
        { x: CENTER_X + 444, y: CENTER_Y + 184, w: 56, h: 56 }
      ], hazards: 0
    },
    {
      // 第 4 关：解锁分裂怪与冲锋刺客，平滑提升密度
      name: '裂变暗影', duration: 38, spawnInterval: 0.68, batchMax: 6, maxAlive: 54, initBatch: 12,
      pool: ['goblin', 'goblin', 'bat', 'knight', 'knight', 'stalker', 'stalker', 'splitter', 'splitter', 'skeleton'],
      pillars: [
        { x: CENTER_X - 330, y: CENTER_Y - 230, w: 56, h: 56 },
        { x: CENTER_X + 274, y: CENTER_Y - 230, w: 56, h: 56 },
        { x: CENTER_X - 330, y: CENTER_Y + 174, w: 56, h: 56 },
        { x: CENTER_X + 274, y: CENTER_Y + 174, w: 56, h: 56 }
      ], hazards: 0
    },
    {
      name: '守门者 失谐龙骑', bossType: 'midboss', vanguardDuration: 14, spawnInterval: 0.74, batchMax: 5, maxAlive: 44, initBatch: 10,
      pool: ['goblin', 'bat', 'knight', 'knight', 'stalker', 'splitter', 'skeleton'],
      pillars: [
        { x: CENTER_X - 450, y: CENTER_Y - 28, w: 56, h: 56 },
        { x: CENTER_X + 394, y: CENTER_Y - 28, w: 56, h: 56 },
        { x: CENTER_X - 28, y: CENTER_Y - 290, w: 56, h: 56 },
        { x: CENTER_X - 28, y: CENTER_Y + 234, w: 56, h: 56 }
      ], hazards: 1
    },
    {
      name: '失谐圣堂', duration: 38, spawnInterval: 0.62, batchMax: 7, maxAlive: 60, initBatch: 12,
      pool: ['bat', 'goblin', 'knight', 'knight', 'stalker', 'stalker', 'bomber', 'splitter', 'wisp', 'mage'],
      pillars: [
        { x: CENTER_X - 460, y: CENTER_Y - 240, w: 56, h: 56 },
        { x: CENTER_X + 404, y: CENTER_Y - 240, w: 56, h: 56 },
        { x: CENTER_X - 460, y: CENTER_Y + 184, w: 56, h: 56 },
        { x: CENTER_X + 404, y: CENTER_Y + 184, w: 56, h: 56 }
      ], hazards: 1
    },
    {
      name: '落雷乐章', duration: 40, spawnInterval: 0.58, batchMax: 7, maxAlive: 66, initBatch: 12,
      pool: ['bat', 'goblin', 'knight', 'stalker', 'stalker', 'bomber', 'splitter', 'golem', 'golem', 'mage', 'skeleton'],
      pillars: [
        { x: CENTER_X - 380, y: CENTER_Y - 28, w: 54, h: 54 },
        { x: CENTER_X + 326, y: CENTER_Y - 28, w: 54, h: 54 },
        { x: CENTER_X - 28, y: CENTER_Y - 260, w: 54, h: 54 },
        { x: CENTER_X - 28, y: CENTER_Y + 206, w: 54, h: 54 }
      ], hazards: 1
    },
    {
      name: '迷雾围奏', duration: 40, spawnInterval: 0.54, batchMax: 8, maxAlive: 72, initBatch: 14,
      pool: ['bat', 'knight', 'knight', 'stalker', 'stalker', 'bomber', 'bomber', 'splitter', 'golem', 'golem', 'mage', 'turret'],
      pillars: [
        { x: CENTER_X - 500, y: CENTER_Y - 230, w: 54, h: 54 },
        { x: CENTER_X + 446, y: CENTER_Y - 230, w: 54, h: 54 },
        { x: CENTER_X - 500, y: CENTER_Y + 176, w: 54, h: 54 },
        { x: CENTER_X + 446, y: CENTER_Y + 176, w: 54, h: 54 }
      ], hazards: 1
    },
    {
      name: '终幕前夜', duration: 42, spawnInterval: 0.52, batchMax: 8, maxAlive: 76, initBatch: 14,
      pool: ['goblin', 'knight', 'knight', 'stalker', 'stalker', 'bomber', 'splitter', 'splitter', 'golem', 'golem', 'mage', 'turret'],
      pillars: [
        { x: CENTER_X - 430, y: CENTER_Y - 230, w: 54, h: 54 },
        { x: CENTER_X + 376, y: CENTER_Y - 230, w: 54, h: 54 },
        { x: CENTER_X - 430, y: CENTER_Y + 176, w: 54, h: 54 },
        { x: CENTER_X + 376, y: CENTER_Y + 176, w: 54, h: 54 }
      ], hazards: 2
    },
    {
      name: '终幕 星海魔王', bossType: 'boss', vanguardDuration: 14, spawnInterval: 0.64, batchMax: 6, maxAlive: 56, initBatch: 12,
      pool: ['bat', 'knight', 'knight', 'stalker', 'bomber', 'splitter', 'golem', 'mage', 'skeleton'],
      pillars: [
        { x: CENTER_X - 460, y: CENTER_Y - 230, w: 54, h: 54 },
        { x: CENTER_X + 406, y: CENTER_Y - 230, w: 54, h: 54 },
        { x: CENTER_X - 460, y: CENTER_Y + 176, w: 54, h: 54 },
        { x: CENTER_X + 406, y: CENTER_Y + 176, w: 54, h: 54 }
      ], hazards: 2
    }
  ]

  /* 每关微调霓虹主色调（增强切关视觉推进感） */
  var STAGE_NEON_HUES = [
    { grid: 'rgba(130, 178, 255, 0.09)', edge: 'rgba(148, 206, 255, 0.75)', glow: '148, 206, 255' },
    { grid: 'rgba(154, 152, 255, 0.09)', edge: 'rgba(176, 166, 255, 0.75)', glow: '176, 166, 255' },
    { grid: 'rgba(110, 224, 214, 0.09)', edge: 'rgba(116, 238, 220, 0.75)', glow: '116, 238, 220' },
    { grid: 'rgba(246, 150, 204, 0.09)', edge: 'rgba(255, 158, 212, 0.76)', glow: '255, 158, 212' },
    { grid: 'rgba(255, 198, 126, 0.10)', edge: 'rgba(255, 206, 128, 0.78)', glow: '255, 206, 128' },
    { grid: 'rgba(206, 134, 255, 0.10)', edge: 'rgba(220, 154, 255, 0.78)', glow: '220, 154, 255' },
    { grid: 'rgba(122, 204, 255, 0.10)', edge: 'rgba(132, 218, 255, 0.78)', glow: '132, 218, 255' },
    { grid: 'rgba(132, 240, 172, 0.09)', edge: 'rgba(142, 245, 184, 0.76)', glow: '142, 245, 184' },
    { grid: 'rgba(255, 140, 168, 0.10)', edge: 'rgba(255, 152, 180, 0.80)', glow: '255, 152, 180' },
    { grid: 'rgba(255, 216, 132, 0.11)', edge: 'rgba(255, 226, 146, 0.84)', glow: '255, 226, 146' }
  ]

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v }
  function hypot(dx, dy) { return Math.sqrt(dx * dx + dy * dy) }
  function angleDiff(a, b) {
    var d = b - a
    while (d > Math.PI) d -= Math.PI * 2
    while (d < -Math.PI) d += Math.PI * 2
    return d
  }

  function makeLightningPoints(x1, y1, x2, y2, segs, jitter) {
    var pts = [{ x: x1, y: y1 }]
    var dx = x2 - x1, dy = y2 - y1, len = hypot(dx, dy) || 1
    var nx = -dy / len, ny = dx / len
    for (var i = 1; i < segs; i++) {
      var t = i / segs, off = (Math.random() - 0.5) * jitter
      pts.push({ x: x1 + dx * t + nx * off, y: y1 + dy * t + ny * off })
    }
    pts.push({ x: x2, y: y2 })
    return pts
  }

  /* ---- 12x12 像素图标编译器 ---- */
  var PX_PAL = {
    k: '#130e24', w: '#fff9f0', r: '#e63b60', p: '#f698ba', P: '#c85082',
    y: '#ffd866', o: '#e88b35', g: '#6ad98a', G: '#328c59', b: '#70b8ff',
    B: '#3668b8', c: '#7cf2ec', v: '#b17aff', s: '#c8d4e6', S: '#74829e',
    n: '#a86b42', N: '#6b3e24', d: '#353d56'
  }
  var PX_SPRITES = {
    haste: ['....kkkk....', '...kccwkk...', '..kcwwkck...', '...kkkck....', '.....kck....', '....kkck....', '...kccck....', '..kcyyck....', '..kccyck....', '...kkkk.....', '............', '............'],
    might: ['........kkk.', '.......kwwk.', '......kwsSk.', '.....kwsSk..', '....kwsSk...', '..kkwsSk....', '.kyykkSk....', '..kknykk....', '..knnk......', '.kykk.......', '.kk.........', '............'],
    agility: ['.....kkkk...', '....kwwck...', '...kcckk....', '..kkkk......', '..kbbk..kk..', '..kbbk.kwwk.', '..kbbkkwck..', '..kbbbbkk...', '.kBBBBbbk...', '.kyyBBBBk...', '.kkkkkkkk...', '............'],
    reach: ['.......kk...', '......kyk.k.', '.....kyyk.ck', '..kkkyyyk..k', '.kssyyyyk.ck', '.kssyyyyk..k', '..kkkyyyk.ck', '.....kyyk.k.', '....knkyk...', '...knnk.....', '...kkk......', '............'],
    charge: ['....kkkk....', '....kssk....', '.....kk.....', '...kkbbkk...', '..kbwwwwbk..', '..kbwyywbk..', '..kbyyyybk..', '..kbbccbbk..', '..kBBBBBBk..', '...kkkkkk...', '............', '............'],
    vitality: ['............', '..kkk..kkk..', '.krrrkkrppk.', 'krwrrrrrrprk', 'krwrrrrrrrrk', 'krrrrrrrrrrk', '.krrrrrrrrk.', '..krrrrrrk..', '...krrrrk...', '....krrk....', '.....kk.....', '............'],
    crit: ['.....kk.....', '....kyyk....', '....kwwk....', '.kk.kyyk.kk.', 'kyykkwwkkyyk', '.kkwwyywwkk.', '..krrwwrrk..', '.krrkwwkrrk.', '..kk.kk.kk..', '....krrk....', '.....kk.....', '............'],
    aegis: ['..kkkkkkkk..', '.ksbwwwwbsk.', '.ksbbbbbbSk.', '.ksbbwwbbSk.', '.ksbbwwbbSk.', '.ksbbbbbbSk.', '..ksBBBBsk..', '...ksBBsk...', '....kssk....', '.....kk.....', '............', '............'],
    vamp: ['..kkkkkkkk..', '.kyrrrrrryk.', '.kyrwwrrryk.', '..kyrrrryk..', '...kyyyyk...', '....kyyk....', '....kyyk....', '...koyyok...', '..kyyyyyyk..', '..kkkkkkkk..', '............', '............'],
    overdrive: ['............', '.k...kk...k.', 'kyk.kwwk.kyk', 'kyykkyykkyyk', 'kyryyyyyyryk', 'kyyyyyyyyyyk', '.koooooooook', '.kyyyyyyyyk.', '.kkkkkkkkkk.', '............', '............', '............'],
    pickup: ['...kkkkkk...', '..krrkkbbk..', '.krrk..kbbk.', '.krk....kbk.', '.krk....kbk.', '.krk....kbk.', '.kssk..kssk.', '.kwwk..kwwk.', '..kk....kk..', '....kyyk....', '.....kk.....', '............'],
    lifesteal: ['.....kk.....', '....krrk....', '...krwwrk...', '..krrrrrrk..', '..krrppprk..', '.krrpwwprrk.', '.krrrrrrrrk.', '..krrrrrrk..', '...krrrrk...', '....krrk....', '.....kk.....', '............'],
    regen: ['....kkkk....', '...kggggk...', '..kgwggggk..', '.kggwgggggk.', '.kggwwwwggk.', '.kggwgggggk.', '.kggggggggk.', '..kgGggGgk..', '...kggggk...', '....kkkk....', '............', '............'],
    pick_star: ['.....kk.....', '....kyyk....', '...kywwyk...', '.kkyyyyyykk.', 'kyywwyywwyyk', '.kkyyyyyykk.', '..kyyPPyyk..', '..kyk..kyk..', '..kk....kk..', '............', '............', '............'],
    haruhikage_score: ['...kkkkkk...', '..kddddddk..', '.kdkyyyykdk.', '.kdykddkydk.', '.kdykwwkydk.', '.kdykwwkydk.', '.kdykddkydk.', '.kdkyyyykdk.', '..kddddddk..', '...kkkkkk...', '............', '............'],
    reverb_pedal: ['..kkkkkkkk..', '.kvvvvvvvvk.', '.kvwwvvwwvk.', '.kvvvvvvvvk.', '.kvkddddkvk.', '.kvkdkkdkvk.', '.kvkdkkdkvk.', '.kvkddddkvk.', '.kvvryyvvvk.', '..kkkkkkkk..', '............', '............'],
    spotlight_rig: ['....kkkk....', '...kddddk...', '..kdssssdk..', '..kdwyywdk..', '...kkyykk...', '..kppyyppk..', '.kppwwwwppk.', '.kpwwyywwpk.', '..kppyyppk..', '...kkkkkk...', '............', '............'],
    arc_pedal: ['..kkkkkkkk..', '.kbbbbbbbbk.', '.kbbkyykbbk.', '.kbkywkbbbk.', '.kbywyykbbk.', '.kbbkywkbbk.', '.kbbkykbbbk.', '.kbkddddkbk.', '.kbbbbbbbbk.', '..kkkkkkkk..', '............', '............'],
    amp_turret: ['.kkkkkkkkkk.', '.kddddddddk.', '.kdyyccyydk.', '.kdkkkkkkdk.', '.kdkSwwSkdk.', '.kdkwccwkdk.', '.kdkSwwSkdk.', '.kdkkkkkkdk.', '.kddddddddk.', '.kkkkkkkkkk.', '............', '............'],
    sakiko_keys: ['............', '.kkkkkkkkkk.', '.kwkwkwkwkwk', '.kwkwkwkwkwk', '.kwkwkwkwkwk', '.kwwwwwwwwwk', '.kbbbbbbbbbk', '.kBBBBBBBBBk', '.kkkkkkkkkk.', '............', '............', '............'],
    live_ticket: ['....kkkk....', '...kppwwk...', '..kppwyywk..', '..kppwyywk..', '...kppwwk...', '....kwwk....', '...kpwwpk...', '..kppwwppk..', '..kpywwypk..', '...kkkkkk...', '............', '............']
  }

  var pxIconCache = {}
  function getPixelIcon(id) {
    if (pxIconCache[id]) return pxIconCache[id]
    var rows = PX_SPRITES[id] || PX_SPRITES.crit
    var rects = []
    for (var y = 0; y < rows.length; y++) {
      var row = rows[y]
      for (var x = 0; x < row.length; x++) {
        var col = PX_PAL[row[x]]
        if (col) rects.push('<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + col + '"/>')
      }
    }
    var svg = '<svg class="aq-px-ico" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">' + rects.join('') + '</svg>'
    pxIconCache[id] = svg
    return svg
  }

  function findRelic(id) {
    for (var i = 0; i < RELICS.length; i++) if (RELICS[i].id === id) return RELICS[i]
    return null
  }

  /* =========================================================================
     音频与 BGM 管理器（独立 BGM / SFX 音量 + 三档平滑淡入淡出 + 首次交互解锁）
     ========================================================================= */
  function createAudioManager() {
    var ctx = null
    var muted = false
    var bgmVol = 0.65
    var sfxVol = 0.80
    var unlocked = false
    var currentScene = null // 'lobby' | 'battle' | 'boss'

    try {
      muted = localStorage.getItem(MUTE_KEY) === '1'
      var bv = parseFloat(localStorage.getItem(BGM_VOL_KEY))
      var sv = parseFloat(localStorage.getItem(SFX_VOL_KEY))
      if (!isNaN(bv)) bgmVol = clamp(bv, 0, 1)
      if (!isNaN(sv)) sfxVol = clamp(sv, 0, 1)
    } catch (e) {}

    var bgmMaster = null
    var sfxMaster = null
    var sceneGains = {}
    var htmlAudios = {}
    var seqTimer = null
    var seqStep = 0

    function ensureCtx() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return null
        ctx = new AC()
        bgmMaster = ctx.createGain()
        sfxMaster = ctx.createGain()
        bgmMaster.connect(ctx.destination)
        sfxMaster.connect(ctx.destination)
        applyVolumes(true)
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {})
      }
      return ctx
    }

    function applyVolumes(immediate) {
      if (!ctx || !bgmMaster || !sfxMaster) return
      var now = ctx.currentTime
      var bv = muted ? 0.0001 : Math.max(0.0001, bgmVol)
      var sv = muted ? 0.0001 : Math.max(0.0001, sfxVol)
      if (immediate) {
        bgmMaster.gain.setValueAtTime(bv, now)
        sfxMaster.gain.setValueAtTime(sv, now)
      } else {
        bgmMaster.gain.cancelScheduledValues(now)
        bgmMaster.gain.setTargetAtTime(bv, now, 0.06)
        sfxMaster.gain.cancelScheduledValues(now)
        sfxMaster.gain.setTargetAtTime(sv, now, 0.04)
      }
      Object.keys(htmlAudios).forEach(function (k) {
        var entry = htmlAudios[k]
        if (entry && entry.audio) {
          var tCfg = BGM_CONFIG.tracks[k]
          var base = tCfg ? tCfg.volume : 0.65
          entry.audio.volume = muted ? 0 : clamp(entry.fade * bgmVol * base, 0, 1)
        }
      })
    }

    function unlock() {
      if (unlocked) {
        if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () {})
        return
      }
      unlocked = true
      ensureCtx()
      if (!currentScene) setBgmScene('lobby')
      else startBgmEngine()
    }

    /* 内置三档纯音乐合成序列（在未配置外部 mp3 时提供优雅默认配乐） */
    var SEQUENCES = {
      lobby: {
        // 舒缓钢琴/八音盒风 D大调分解和弦（适配《春日影》温暖静谧氛围）
        bpm: 92,
        lead: [587.3, 659.3, 740.0, 880.0, 740.0, 659.3, 587.3, 493.9, 587.3, 740.0, 880.0, 1174.7, 987.8, 880.0, 740.0, 659.3],
        bass: [146.8, 0, 220.0, 0, 196.0, 0, 246.9, 0, 185.0, 0, 220.0, 0, 196.0, 0, 164.8, 0],
        leadWave: 'sine', bassWave: 'triangle', leadVol: 0.075, bassVol: 0.055, decay: 0.48
      },
      battle: {
        // 快节奏 8-bit 摇滚变奏（明亮、律动感强）
        bpm: 144,
        lead: [523.3, 659.3, 784.0, 659.3, 880.0, 784.0, 659.3, 587.3, 659.3, 784.0, 1046.5, 987.8, 880.0, 784.0, 659.3, 784.0],
        bass: [130.8, 130.8, 196.0, 130.8, 174.6, 174.6, 220.0, 174.6, 196.0, 196.0, 246.9, 196.0, 164.8, 164.8, 196.0, 220.0],
        leadWave: 'square', bassWave: 'sawtooth', leadVol: 0.036, bassVol: 0.042, decay: 0.16
      },
      boss: {
        // 厚重紧凑小调 Boss / 无尽主题
        bpm: 158,
        lead: [440.0, 466.2, 523.3, 440.0, 587.3, 523.3, 466.2, 440.0, 659.3, 587.3, 523.3, 466.2, 440.0, 392.0, 440.0, 523.3],
        bass: [110.0, 110.0, 110.0, 130.8, 116.5, 116.5, 146.8, 116.5, 130.8, 130.8, 164.8, 130.8, 98.0, 98.0, 110.0, 123.5],
        leadWave: 'sawtooth', bassWave: 'sawtooth', leadVol: 0.042, bassVol: 0.056, decay: 0.15
      }
    }

    function getSceneGain(scene) {
      var c = ensureCtx()
      if (!c) return null
      if (!sceneGains[scene]) {
        var g = c.createGain()
        g.gain.setValueAtTime(0.0001, c.currentTime)
        g.connect(bgmMaster)
        sceneGains[scene] = g
      }
      return sceneGains[scene]
    }

    function playSynthStep() {
      if (!unlocked || muted || !ctx || ctx.state !== 'running' || !currentScene) return
      var tCfg = BGM_CONFIG.tracks[currentScene]
      if (tCfg && tCfg.url && htmlAudios[currentScene] && !htmlAudios[currentScene].failed) return

      var seq = SEQUENCES[currentScene] || SEQUENCES.lobby
      var sg = getSceneGain(currentScene)
      if (!sg) return
      var now = ctx.currentTime
      var idx = seqStep % seq.lead.length
      seqStep++

      var lf = seq.lead[idx]
      if (lf > 0) {
        var o1 = ctx.createOscillator(), g1 = ctx.createGain()
        o1.type = seq.leadWave
        o1.frequency.setValueAtTime(lf, now)
        g1.gain.setValueAtTime(0.0001, now)
        g1.gain.exponentialRampToValueAtTime(seq.leadVol, now + 0.014)
        g1.gain.exponentialRampToValueAtTime(0.0001, now + seq.decay)
        o1.connect(g1); g1.connect(sg)
        o1.start(now); o1.stop(now + seq.decay + 0.03)
      }
      var bf = seq.bass[idx]
      if (bf > 0) {
        var o2 = ctx.createOscillator(), g2 = ctx.createGain()
        o2.type = seq.bassWave
        o2.frequency.setValueAtTime(bf, now)
        g2.gain.setValueAtTime(0.0001, now)
        g2.gain.exponentialRampToValueAtTime(seq.bassVol, now + 0.012)
        g2.gain.exponentialRampToValueAtTime(0.0001, now + seq.decay * 0.9)
        o2.connect(g2); g2.connect(sg)
        o2.start(now); o2.stop(now + seq.decay + 0.03)
      }
    }

    function restartSeqTimer() {
      if (seqTimer) { clearInterval(seqTimer); seqTimer = null }
      if (!currentScene) return
      var seq = SEQUENCES[currentScene] || SEQUENCES.lobby
      var stepMs = Math.round((60 / seq.bpm / 2) * 1000)
      seqTimer = setInterval(playSynthStep, stepMs)
    }

    function startBgmEngine() {
      var c = ensureCtx()
      if (!c || !currentScene) return
      var now = c.currentTime
      var fade = BGM_CONFIG.fadeSeconds || 0.75

      // 交叉淡入淡出 Web Audio 场景通道
      ;['lobby', 'battle', 'boss'].forEach(function (sc) {
        var g = getSceneGain(sc)
        if (!g) return
        g.gain.cancelScheduledValues(now)
        var target = sc === currentScene ? 1.0 : 0.0001
        g.gain.setTargetAtTime(target, now, fade * 0.35)
      })

      // 若配置了本地音频 URL，则同步使用 HTMLAudio 淡入淡出（加载失败自动无缝回退合成器）
      var tCfg = BGM_CONFIG.tracks[currentScene]
      if (tCfg && tCfg.url) {
        if (!htmlAudios[currentScene]) {
          var el = new Audio(tCfg.url)
          el.loop = true
          el.preload = 'auto'
          var entry = { audio: el, fade: 0, failed: false }
          el.addEventListener('error', function () { entry.failed = true })
          htmlAudios[currentScene] = entry
        }
        var curEntry = htmlAudios[currentScene]
        if (!curEntry.failed) {
          curEntry.audio.play().catch(function () {})
        }
      }
      restartSeqTimer()
    }

    function updateBgmFades(dt) {
      Object.keys(htmlAudios).forEach(function (k) {
        var entry = htmlAudios[k]
        if (!entry || !entry.audio || entry.failed) return
        var target = k === currentScene ? 1 : 0
        var rate = dt / Math.max(0.2, BGM_CONFIG.fadeSeconds || 0.75)
        if (entry.fade < target) entry.fade = Math.min(target, entry.fade + rate)
        else if (entry.fade > target) entry.fade = Math.max(target, entry.fade - rate)
        var base = BGM_CONFIG.tracks[k] ? BGM_CONFIG.tracks[k].volume : 0.65
        entry.audio.volume = muted ? 0 : clamp(entry.fade * bgmVol * base, 0, 1)
        if (entry.fade <= 0.001 && !entry.audio.paused && target === 0) entry.audio.pause()
      })
    }

    function setBgmScene(scene) {
      if (currentScene === scene) return
      currentScene = scene
      seqStep = 0
      if (unlocked) startBgmEngine()
    }

    function tone(freq, offset, dur, peak, type, endFreq) {
      if (muted || sfxVol <= 0.001) return
      var c = ensureCtx()
      if (!c || !sfxMaster) return
      var now = c.currentTime + (offset || 0)
      var osc = c.createOscillator(), gain = c.createGain()
      osc.type = type || 'triangle'
      osc.frequency.setValueAtTime(freq, now)
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur)
      osc.connect(gain); gain.connect(sfxMaster)
      osc.start(now); osc.stop(now + dur + 0.02)
    }

    return {
      unlock: unlock,
      setBgmScene: setBgmScene,
      updateBgmFades: updateBgmFades,
      isMuted: function () { return muted },
      getBgmVol: function () { return bgmVol },
      getSfxVol: function () { return sfxVol },
      setBgmVol: function (v) {
        bgmVol = clamp(v, 0, 1)
        try { localStorage.setItem(BGM_VOL_KEY, String(bgmVol)) } catch (e) {}
        applyVolumes(false)
      },
      setSfxVol: function (v) {
        sfxVol = clamp(v, 0, 1)
        try { localStorage.setItem(SFX_VOL_KEY, String(sfxVol)) } catch (e) {}
        applyVolumes(false)
      },
      toggleMute: function () {
        muted = !muted
        try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0') } catch (e) {}
        applyVolumes(false)
        return muted
      },
      slash: function (c) { var f = [293.7, 369.9, 493.9][c % 3]; tone(f, 0, 0.16, 0.075, 'sawtooth', f * 0.62); tone(f * 1.5, 0.01, 0.12, 0.05, 'triangle', f * 1.9) },
      shoot: function (c) { var f = [587.3, 659.3, 740.0, 880.0][c % 4]; tone(f, 0, 0.12, 0.055, 'sine', f * 0.72); tone(f * 2, 0, 0.06, 0.03, 'triangle', f * 1.4) },
      chord: function () { tone(293.7, 0, 0.25, 0.06, 'triangle'); tone(440.0, 0.015, 0.25, 0.055, 'sine'); tone(587.3, 0.03, 0.28, 0.05, 'sine') },
      ultReady: function () { tone(659.25, 0, 0.18, 0.075, 'sine'); tone(880.0, 0.06, 0.22, 0.08, 'triangle'); tone(1318.5, 0.12, 0.38, 0.075, 'sine') },
      ult: function () { [392, 493.9, 587.3, 784, 987.8].forEach(function (n, i) { tone(n, i * 0.045, 0.5, 0.075, 'triangle') }) },
      dash: function () { tone(480, 0, 0.12, 0.05, 'sine', 200) },
      hit: function () { tone(165, 0, 0.07, 0.055, 'sawtooth', 85) },
      crit: function () { tone(784, 0, 0.13, 0.06, 'triangle', 1174) },
      deflect: function () { tone(1046, 0, 0.18, 0.08, 'sine', 1568); tone(1568, 0.02, 0.15, 0.05, 'triangle', 2093) },
      hurt: function () { tone(145, 0, 0.22, 0.095, 'sawtooth', 62) },
      heal: function () { tone(523.3, 0, 0.16, 0.06, 'sine'); tone(659.3, 0.06, 0.2, 0.06, 'sine') },
      gem: function () { tone(840 + Math.random() * 140, 0, 0.06, 0.028, 'sine', 1240) },
      coin: function () { tone(1174, 0, 0.07, 0.038, 'triangle', 1568) },
      magnet: function () { [440, 587.3, 784, 1174.7].forEach(function (n, i) { tone(n, i * 0.04, 0.24, 0.065, 'sine', n * 1.15) }) },
      buy: function () { tone(659.3, 0, 0.1, 0.065, 'triangle'); tone(987.8, 0.07, 0.18, 0.07, 'sine') },
      stageClear: function () { [523.3, 659.3, 784.0, 1046.5, 1318.5].forEach(function (n, i) { tone(n, i * 0.075, 0.55, 0.075, 'triangle') }) },
      shopDrop: function () { tone(196, 0, 0.22, 0.09, 'triangle', 88); tone(587.3, 0.06, 0.28, 0.065, 'sine', 880) },
      boon: function () { [523.3, 659.3, 784.0].forEach(function (n, i) { tone(n, i * 0.05, 0.32, 0.055, 'triangle') }) },
      stamp: function () { tone(140, 0, 0.18, 0.11, 'sawtooth', 65); tone(523.3, 0.04, 0.35, 0.07, 'triangle', 784) }
    }
  }

  /* =========================================================================
     主应用入口
     ========================================================================= */
  function initApp() {
    var canvas = document.getElementById('game-canvas')
    if (!canvas) return
    var ctx = canvas.getContext('2d')

    /* DOM 引用 */
    var elTouchZone = document.getElementById('aq-touch-zone')
    var elJoyBase = document.getElementById('aq-joy-base')
    var elJoyKnob = document.getElementById('aq-joy-knob')

    var elHudAvatar = document.getElementById('aq-hud-avatar')
    var elHpFill = document.getElementById('aq-hp-fill')
    var elHpLag = document.getElementById('aq-hp-lag')
    var elShieldFill = document.getElementById('aq-shield-fill')
    var elHpText = document.getElementById('aq-hp-text')
    var elLvText = document.getElementById('aq-lv-text')
    var elXpFill = document.getElementById('aq-xp-fill')
    var elXpNum = document.getElementById('aq-xp-num')
    var elGoldVal = document.getElementById('aq-gold-val')
    var elTimerPill = document.getElementById('aq-timer-pill')
    var elTimerLabel = document.getElementById('aq-timer-label')
    var elTimerVal = document.getElementById('aq-timer-val')
    var elNextStageBar = document.getElementById('aq-next-stage-bar')
    var elQuickNextBtn = document.getElementById('aq-quick-next-btn')
    var elRelicGrid = document.getElementById('aq-relic-grid')
    var elDashOrb = document.getElementById('aq-dash-orb')
    var elDashRing = document.getElementById('aq-dash-ring')
    var elDashMask = document.getElementById('aq-dash-mask')
    var elDashPct = document.getElementById('aq-dash-pct')
    var elUltOrb = document.getElementById('aq-ult-orb')
    var elUltRing = document.getElementById('aq-ult-ring')
    var elUltPct = document.getElementById('aq-ult-pct')
    var elUltLabel = document.getElementById('aq-ult-label')
    var elModeTag = document.getElementById('aq-mode-tag')
    var elStageNum = document.getElementById('aq-stage-num')
    var elStageName = document.getElementById('aq-stage-name')
    var elBoonCount = document.getElementById('aq-boon-count')
    var elScore = document.getElementById('aq-score')
    var elBanner = document.getElementById('aq-banner')
    var elBossBar = document.getElementById('aq-boss-bar')
    var elBossName = document.getElementById('aq-boss-name')
    var elBossHpText = document.getElementById('aq-boss-hp-text')
    var elBossFill = document.getElementById('aq-boss-fill')

    var elClearBanner = document.getElementById('aq-clear-banner')
    var elClearStageText = document.getElementById('aq-clear-stage-text')
    var elClearSubText = document.getElementById('aq-clear-sub-text')
    var elStageIntro = document.getElementById('aq-stage-intro')
    var elIntroStageText = document.getElementById('aq-intro-stage-text')
    var elIntroSubText = document.getElementById('aq-intro-sub-text')

    var elStartOverlay = document.getElementById('aq-start-overlay')
    var elStartBtn = document.getElementById('aq-start-btn')
    var elResumeBtn = document.getElementById('aq-resume-btn')
    var elStartRankBtn = document.getElementById('aq-start-rank-btn')

    var elBoonOverlay = document.getElementById('aq-boon-overlay')
    var elBoonBadge = document.getElementById('aq-boon-badge')
    var elBoonTitle = document.getElementById('aq-boon-title')
    var elBoonGrid = document.getElementById('aq-boon-grid')

    var elShopOverlay = document.getElementById('aq-shop-overlay')
    var elShopTitle = document.getElementById('aq-shop-title')
    var elShopHp = document.getElementById('aq-shop-hp')
    var elShopGold = document.getElementById('aq-shop-gold')
    var elShopRefreshBtn = document.getElementById('aq-shop-refresh-btn')
    var elShopCloseBtn = document.getElementById('aq-shop-close-btn')
    var elShopGrid = document.getElementById('aq-shop-grid')
    var elShopOwned = document.getElementById('aq-shop-owned')
    var elShopNextBtn = document.getElementById('aq-shop-next-btn')

    var elPauseBtn = document.getElementById('aq-pause-btn')
    var elPauseModal = document.getElementById('aq-pause-modal')
    var elPauseCloseBtn = document.getElementById('aq-pause-close-btn')
    var elPauseResumeBtn = document.getElementById('aq-pause-resume-btn')
    var elPauseRankBtn = document.getElementById('aq-pause-rank-btn')
    var elPauseRestartBtn = document.getElementById('aq-pause-restart-btn')
    var elPauseMuteBtn = document.getElementById('aq-pause-mute-btn')
    var elBgmVol = document.getElementById('aq-bgm-vol')
    var elBgmVolVal = document.getElementById('aq-bgm-vol-val')
    var elSfxVol = document.getElementById('aq-sfx-vol')
    var elSfxVolVal = document.getElementById('aq-sfx-vol-val')

    var elMileOverlay = document.getElementById('aq-milestone-overlay')
    var elMileScore = document.getElementById('aq-mile-score')
    var elMileBoons = document.getElementById('aq-mile-boons')
    var elContinueHardBtn = document.getElementById('aq-continue-hard-btn')
    var elMileFinishBtn = document.getElementById('aq-mile-finish-btn')
    var elMileRankBtn = document.getElementById('aq-mile-rank-btn')

    var elEndOverlay = document.getElementById('aq-end-overlay')
    var elEndStamp = document.getElementById('aq-end-stamp')
    var elEndBadge = document.getElementById('aq-end-badge')
    var elEndTitle = document.getElementById('aq-end-title')
    var elEndDesc = document.getElementById('aq-end-desc')
    var elEndScore = document.getElementById('aq-end-score')
    var elEndBest = document.getElementById('aq-end-best')
    var elEndKills = document.getElementById('aq-end-kills')
    var elEndTime = document.getElementById('aq-end-time')
    var elDmgTotal = document.getElementById('aq-dmg-total')
    var elDamageBars = document.getElementById('aq-damage-bars')
    var elEndRankHint = document.getElementById('aq-end-rank-hint')
    var elEndRankPreview = document.getElementById('aq-end-rank-preview')
    var elEndRankForm = document.getElementById('aq-end-rank-form')
    var elEndNameInput = document.getElementById('aq-end-name-input')
    var elEndUploadBtn = document.getElementById('aq-end-upload-btn')
    var elEndRankMsg = document.getElementById('aq-end-rank-msg')
    var elAgainBtn = document.getElementById('aq-again-btn')
    var elOpenRankBtn = document.getElementById('aq-open-rank-btn')
    var elEndMygoBox = document.getElementById('aq-end-mygo-box')

    var elBuildBtn = document.getElementById('aq-build-btn')
    var elBuildModal = document.getElementById('aq-build-modal')
    var elBuildSummary = document.getElementById('aq-build-summary')
    var elBuildGear = document.getElementById('aq-build-gear')
    var elBuildList = document.getElementById('aq-build-list')
    var elMuteBtn = document.getElementById('aq-mute-btn')

    var elRankModal = document.getElementById('aq-rank-modal')
    var elRankForm = document.getElementById('aq-rank-form')
    var elNameInput = document.getElementById('aq-name-input')
    var elSubmitBtn = document.getElementById('aq-submit-btn')
    var elRankMsg = document.getElementById('aq-rank-msg')
    var elRankList = document.getElementById('aq-rank-list')
    var elRankPrev = document.getElementById('aq-rank-prev')
    var elRankNext = document.getElementById('aq-rank-next')
    var elRankPage = document.getElementById('aq-rank-page')

    var audio = createAudioManager()
    var bestScore = 0, mygoUnlocked = false
    try {
      bestScore = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0
      mygoUnlocked = localStorage.getItem(UNLOCK_KEY) === '1'
    } catch (e) {}

    /* 全屏动态视口参数（零黑边） */
    var selectedCharId = 'anon'
    var viewW = 1, viewH = 1, dpr = 1, camScale = 1, visW = 960, visH = 540
    var camX = CENTER_X - 480, camY = CENTER_Y - 270
    var isCoarsePointer = false

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      viewW = Math.max(320, window.innerWidth)
      viewH = Math.max(240, window.innerHeight)
      canvas.width = Math.round(viewW * dpr)
      canvas.height = Math.round(viewH * dpr)
      isCoarsePointer = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches
      // 动态缩放使桌面与手机横屏都铺满全屏且视野均衡
      camScale = clamp(Math.min(viewW / 920, viewH / 540), 0.68, 1.32)
      visW = viewW / camScale
      visH = viewH / camScale
    }

    var SCENES = [
      { id: 'courtyard', act: '第一幕', name: '月夜星庭' },
      { id: 'cathedral', act: '第二幕', name: '玫瑰彩窗教堂' },
      { id: 'rooftop', act: '第三幕', name: '樱雨天台' },
      { id: 'opera', act: '第四幕', name: '深渊剧场' },
      { id: 'astral', act: '终幕无尽', name: '星海彼岸' }
    ]
    function getScene(num) {
      if (num > 20) return SCENES[4]
      return SCENES[Math.min(3, Math.floor((num - 1) / 5))]
    }
    function getStageHue(num) {
      return STAGE_NEON_HUES[(num - 1) % STAGE_NEON_HUES.length]
    }

    var fireflies = []
    for (var fi = 0; fi < 72; fi++) {
      fireflies.push({ x: Math.random() * WORLD_W, y: Math.random() * WORLD_H, r: 1.2 + Math.random() * 2.0, phase: Math.random() * Math.PI * 2, speed: 0.6 + Math.random() * 1.2 })
    }
    var rainRipples = []
    for (var rr = 0; rr < 28; rr++) {
      rainRipples.push({ x: PLAY_MIN_X + Math.random() * PLAY_W, y: PLAY_MIN_Y + Math.random() * PLAY_H, phase: Math.random() * 2.2 })
    }
    var astralStars = []
    for (var as = 0; as < 56; as++) {
      astralStars.push({ x: PLAY_MIN_X + 24 + Math.random() * (PLAY_W - 48), y: PLAY_MIN_Y + 24 + Math.random() * (PLAY_H - 48), r: 1 + Math.random() * 1.9, p: Math.random() * Math.PI * 2 })
    }

    /* =====================================================================
       核心运行状态
       ===================================================================== */
    var state = 'title' // 'title' | 'playing' | 'draft' | 'shop' | 'paused' | 'milestone' | 'gameover'
    var prevStateBeforePause = 'playing'
    var stageNum = 1, curTpl = STAGE_TEMPLATES[0]
    var stageTimer = 34, stageElapsed = 0, runElapsed = 0
    var spawnTimer = 0.5, bossSpawned = false
    var endlessElapsed = 0, endlessBossTimer = 45, endlessHealTimer = 60
    var hazardLevel = 0, hazardTimer = 2.6, score = 0, gold = 0, elapsed = 0
    var hitstop = 0, shake = 0, clearSlowmoTimer = 0, hurtVignette = 0
    var stageDamaged = false, stageMagnetDropped = false
    var ultWasReady = false, lockedTarget = null
    var draftChoices = [], pendingChoiceIdx = -1, pendingLevelUps = 0

    /* 过关演出与中央幕间商店实体 */
    var stagePhase = 'combat' // 'combat' | 'clearing' | 'intermission'
    var pendingStageClear = false
    var clearDelayTimer = 0
    var clearBannerTimer = 0
    var stageIntroTimer = 0
    var clearWave = null // { x, y, r, maxR, life, maxLife }
    var shopEntity = null // { x, y, dropY, dropVel, bounce, active, glowPulse, insideLock }
    var shopItems = [] // 4 张商品卡
    var shopLockedMemory = [null, null, null, null] // 跨关锁定保留
    var shopRefreshCount = 0
    var shopPricesRefresh = [15, 25, 40, 60, 80]

    /* 玩家、构筑、商店器材、伤害统计与回复冷却 */
    var player = null
    var boons = {}
    var relics = [] // [{ id, lv }] 最多 6 格，每件上限 Lv.5
    var gearBonuses = {
      dmgBonus: 0, atkSpdBonus: 0, moveBonus: 0, critBonus: 0, critDmgBonus: 0,
      chargeBonus: 0, pickupRange: 0, nextTempShield: 0,
      lifestealBonus: 0, killHealBonus: 0, regenBonus: 0
    }
    var damageStats = {} // { basic, ult, other, relic_<id> }
    var kills = 0
    var lifestealCd = 0
    var regenTimer = 5.0
    var killHealProgress = 0
    var frameErrorCount = 0

    /* 实体与特效容器 */
    var pillars = [], enemies = [], spawnRifts = [], projectiles = []
    var slashes = [], blasts = [], bolts = [], decals = [], hazards = []
    var pianoZones = [], soundPillars = [], critScars = [], spotlights = [], laserBeams = []
    var delayedActions = [] // { timer, fn }
    var pickups = [], xpGems = [], goldCoins = []
    var particles = [], sparks = [], floatTexts = [], ghosts = []

    /* 遗器独立武装计时器 */
    var weaponTimers = {
      reverb: 0, spotlight: 0, arc: 0, amp: 0, keys: 0, laser: 0, vinylWave: 0
    }

    var keys = {}
    var joyVec = { x: 0, y: 0 }

    function xpToNext(lv) {
      return Math.round(32 + (lv - 1) * 26 + Math.pow(lv - 1, 1.52) * 12)
    }

    function formatClock(sec) {
      var s = Math.max(0, Math.ceil(sec))
      var m = Math.floor(s / 60), r = s % 60
      return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r
    }

    function pad2(n) { return n < 10 ? '0' + n : String(n) }

    function boonStack(id) { return boons[id] || 0 }
    function relicLv(id) {
      for (var i = 0; i < relics.length; i++) if (relics[i].id === id) return relics[i].lv || 1
      return 0
    }
    function totalBuildCount() {
      var n = 0
      relics.forEach(function (r) { n += (r.lv || 1) })
      Object.keys(boons).forEach(function (k) { n += boons[k] })
      return n
    }

    function recordDamage(sourceKey, amount) {
      if (!amount || amount <= 0) return
      var key = sourceKey || 'other'
      damageStats[key] = (damageStats[key] || 0) + Math.round(amount)
    }

    function weaponSizeScale(lv) {
      return 1 + Math.max(0, (lv || 1) - 1) * 0.24
    }

    function getStats() {
      var ch = CHARS[player.charId]
      var mutBuffSpd = (player.mutsumiUltBuff > 0) ? 0.35 : 0
      var mutBuffAtk = (player.mutsumiUltBuff > 0) ? 0.45 : 0
      var dmgMul = 1 + boonStack('might') * 0.14 + boonStack('vamp') * 0.08 + gearBonuses.dmgBonus
      var atkSpdMul = 1 + boonStack('haste') * 0.12 + gearBonuses.atkSpdBonus + mutBuffAtk
      var speedMul = 1 + boonStack('agility') * 0.09 + gearBonuses.moveBonus + mutBuffSpd
      var dashCdMul = Math.pow(0.90, boonStack('agility')) * Math.max(0.55, 1 - gearBonuses.moveBonus * 0.6)
      var reachMul = 1 + boonStack('reach') * 0.15
      var critRate = Math.min(0.85, ch.crit + boonStack('crit') * 0.10 + gearBonuses.critBonus)
      var critDmg = 1.60 + boonStack('crit') * 0.22 + gearBonuses.critDmgBonus
      var chargeMul = 1 + boonStack('charge') * 0.22 + gearBonuses.chargeBonus
      var pickupRange = 54 + boonStack('pickup') * 38 + gearBonuses.pickupRange
      var lifestealStacks = boonStack('lifesteal') + (gearBonuses.lifestealBonus || 0)
      var killHealStacks = boonStack('vamp') + (gearBonuses.killHealBonus || 0)
      var regenStacks = boonStack('regen') + (gearBonuses.regenBonus || 0)
      return {
        dmgMul: dmgMul, atkSpdMul: atkSpdMul, speed: ch.speed * speedMul,
        dashCdMul: dashCdMul, reachMul: reachMul, critRate: critRate,
        critDmg: critDmg, chargeMul: chargeMul, pickupRange: pickupRange,
        lifestealStacks: lifestealStacks, killHealStacks: killHealStacks, regenStacks: regenStacks
      }
    }

    function applyCharTheme(charId) {
      var ch = CHARS[charId] || CHARS.anon
      document.documentElement.style.setProperty('--aq-accent', ch.accent)
      document.documentElement.style.setProperty('--aq-accent-rgb', ch.rgb)
      if (elHudAvatar) elHudAvatar.src = ch.avatar
      if (elUltLabel) elUltLabel.textContent = ch.ultName
    }

    /* =====================================================================
       HUD 更新
       ===================================================================== */
    function renderRelicGrid() {
      if (!elRelicGrid) return
      elRelicGrid.innerHTML = ''
      for (var i = 0; i < MAX_RELIC_SLOTS; i++) {
        var entry = relics[i]
        var cell = document.createElement('button')
        cell.type = 'button'
        if (!entry) {
          cell.className = 'aq-relic-cell is-empty'
          cell.textContent = '+'
          cell.title = '空武装槽'
        } else {
          var r = findRelic(entry.id)
          if (!r) continue
          var lv = entry.lv || 1
          cell.className = 'aq-relic-cell rarity-' + r.rarity + (lv >= MAX_WEAPON_LV ? ' is-maxlv' : '')
          var lvDesc = r.lvDesc[Math.min(lv - 1, r.lvDesc.length - 1)]
          cell.innerHTML =
            '<span class="aq-relic-ico">' + getPixelIcon(r.id) + '</span>' +
            '<span class="aq-relic-lv">Lv' + lv + '</span>' +
            '<div class="aq-relic-tip"><strong>' + r.name + ' Lv.' + lv + (lv >= MAX_WEAPON_LV ? ' MAX' : '') + '</strong><span>' + lvDesc + '</span></div>'
        }
        cell.addEventListener('click', openBuildModal)
        elRelicGrid.appendChild(cell)
      }
    }

    function updateXpBar() {
      if (!player) return
      var pct = clamp((player.xp / Math.max(1, player.xpNeed)) * 100, 0, 100)
      if (elLvText) elLvText.textContent = 'LV ' + player.level
      if (elXpFill) elXpFill.style.width = pct.toFixed(1) + '%'
      if (elXpNum) elXpNum.textContent = Math.floor(player.xp) + '/' + player.xpNeed
    }

    function updateGoldHud() {
      if (elGoldVal) elGoldVal.textContent = String(gold)
    }

    function updateSkillOrbs() {
      if (!player) return
      var dashReady = player.dashCd <= 0
      var dashRatio = dashReady ? 0 : clamp(player.dashCd / Math.max(0.05, player.dashMaxCd || 0.72), 0, 1)
      if (elDashRing) elDashRing.style.strokeDashoffset = (ULT_CIRC * dashRatio).toFixed(2)
      if (elDashMask) elDashMask.style.setProperty('--cd-deg', (dashRatio * 360).toFixed(1) + 'deg')
      if (elDashPct) elDashPct.textContent = dashReady ? '就绪' : (player.dashCd.toFixed(1) + 's')
      if (elDashOrb) elDashOrb.classList.toggle('is-ready', dashReady)

      var pct = Math.min(100, Math.floor(player.energy))
      var ready = pct >= 100
      if (elUltRing) elUltRing.style.strokeDashoffset = (ULT_CIRC * (1 - pct / 100)).toFixed(2)
      if (elUltPct) elUltPct.textContent = ready ? '就绪!' : (pct + '%')
      if (elUltOrb) elUltOrb.classList.toggle('is-ready', ready)
      if (ready && !ultWasReady && state === 'playing') {
        audio.ultReady()
        floatTexts.push({ x: player.x, y: player.y - 36, text: '[Q] ' + CHARS[player.charId].ultName + ' 就绪!', color: '#ffe89c', life: 1.5, maxLife: 1.5 })
        addDecal(player.x, player.y, 46, '#f8e2a8', 0.9)
      }
      ultWasReady = ready
    }

    function updateTimerHud() {
      if (!elTimerPill) return
      if (state !== 'playing' && state !== 'draft' && state !== 'shop') { elTimerPill.hidden = true; return }
      elTimerPill.hidden = false
      var isEndless = stageNum > 20
      if (stagePhase === 'intermission') {
        elTimerLabel.textContent = '幕间休整'
        elTimerVal.textContent = '进入中央商店'
        elTimerPill.classList.remove('is-urgent')
        return
      }
      if (stagePhase === 'clearing') {
        elTimerLabel.textContent = 'STAGE CLEAR'
        elTimerVal.textContent = '演出完成'
        elTimerPill.classList.remove('is-urgent')
        return
      }
      if (isEndless) {
        elTimerLabel.textContent = '无尽存活'
        elTimerVal.textContent = formatClock(endlessElapsed)
        elTimerPill.classList.remove('is-urgent')
      } else if (curTpl && curTpl.bossType) {
        if (!bossSpawned) {
          elTimerLabel.textContent = '首领降临'
          elTimerVal.textContent = formatClock(stageTimer)
          elTimerPill.classList.toggle('is-urgent', stageTimer <= 10)
        } else {
          elTimerLabel.textContent = '讨伐首领'
          elTimerVal.textContent = 'BOSS 战'
          elTimerPill.classList.add('is-urgent')
        }
      } else {
        elTimerLabel.textContent = '生存倒计时'
        elTimerVal.textContent = formatClock(stageTimer)
        elTimerPill.classList.toggle('is-urgent', stageTimer <= 10)
      }
    }

    function renderVitals() {
      if (!player) return
      var hpPct = clamp((player.hp / Math.max(1, player.maxHp)) * 100, 0, 100)
      var shPct = clamp((player.shield / Math.max(1, player.maxHp)) * 100, 0, 100)
      if (elHpFill) elHpFill.style.width = hpPct.toFixed(1) + '%'
      if (elHpLag) elHpLag.style.width = hpPct.toFixed(1) + '%'
      if (elShieldFill) elShieldFill.style.width = shPct.toFixed(1) + '%'
      if (elHpText) {
        elHpText.textContent = Math.max(0, Math.ceil(player.hp)) + '/' + player.maxHp + (player.shield > 0 ? (' +' + Math.ceil(player.shield)) : '')
      }
      if (elBoonCount) elBoonCount.textContent = String(totalBuildCount())
      updateXpBar()
      updateGoldHud()
      updateSkillOrbs()
    }

    function gainEnergy(amount) {
      if (!player) return
      player.energy = Math.min(100, player.energy + amount)
    }

    function scoreMult() { return stageNum > 20 ? 2.2 : stageNum > 10 ? 1.6 : 1 }
    function addScore(pts, x, y, label) {
      var realPts = Math.round(pts * scoreMult())
      score += realPts
      if (elScore) elScore.textContent = String(score)
      if (score > bestScore) { bestScore = score; try { localStorage.setItem(BEST_KEY, String(bestScore)) } catch (e) {} }
      if (typeof x === 'number' && label) floatTexts.push({ x: x, y: y - 12, text: label, color: '#f8e2a8', life: 0.85, maxLife: 0.85 })
    }

    function addDecal(x, y, r, color, life, rune) {
      decals.push({ x: x, y: y, r: r, color: color, life: life || 1.6, maxLife: life || 1.6, rune: !!rune, rot: Math.random() * Math.PI })
      if (decals.length > 22) decals.shift()
    }

    /* 粒子与火花硬上限控制（总计不超过 150 个，超限时覆盖最早粒子防掉帧卡死） */
    function spawnSparks(x, y, color, count, baseAng) {
      var n = Math.min(count || 1, 14)
      for (var i = 0; i < n; i++) {
        if (sparks.length >= MAX_SPARKS) sparks.shift()
        var ang = typeof baseAng === 'number' ? (baseAng + (Math.random() - 0.5) * 1.6) : (Math.random() * Math.PI * 2)
        var spd = 160 + Math.random() * 260
        sparks.push({ x: x, y: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, color: color, life: 0.16 + Math.random() * 0.16, maxLife: 0.32 })
      }
    }

    function spawnParticles(x, y, color, count, speedMul) {
      var mul = speedMul || 1
      var n = Math.min(count || 1, 18)
      for (var i = 0; i < n; i++) {
        if (particles.length >= MAX_PARTICLES) particles.shift()
        var ang = Math.random() * Math.PI * 2, spd = (45 + Math.random() * 145) * mul
        particles.push({ x: x, y: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 2 + Math.random() * 2.6, color: color, life: 0.28 + Math.random() * 0.32, maxLife: 0.6, note: Math.random() > 0.84 ? (Math.random() > 0.5 ? '♪' : '★') : null })
      }
    }

    /* =====================================================================
       强力本地自动存档系统（saveVersion: 2，覆盖全关卡/商店货架/锁定/成长面板）
       ===================================================================== */
    function saveRunState(inShop, overrideStage) {
      if (!player) return
      var stNum = typeof overrideStage === 'number' ? overrideStage : stageNum
      var payload = {
        saveVersion: SAVE_VERSION,
        savedAt: Date.now(),
        charId: player.charId,
        stageNum: stNum,
        mode: stNum > 20 ? 'endless' : (stNum > 10 ? 'hard' : 'normal'),
        inShop: !!inShop,
        score: score,
        gold: gold,
        kills: kills,
        runElapsed: runElapsed,
        hp: Math.max(1, Math.round(player.hp)),
        maxHp: player.maxHp,
        shield: Math.round(player.shield || 0),
        energy: Math.round(player.energy || 0),
        level: player.level,
        xp: Math.round(player.xp || 0),
        boons: Object.assign({}, boons),
        relics: relics.map(function (r) { return { id: r.id, lv: r.lv || 1 } }),
        gearBonuses: Object.assign({}, gearBonuses),
        damageStats: Object.assign({}, damageStats),
        shopItems: inShop ? shopItems.map(function (it) { return it ? Object.assign({}, it) : null }) : [],
        shopLockedMemory: shopLockedMemory.map(function (it) { return it ? Object.assign({}, it) : null }),
        shopRefreshCount: inShop ? shopRefreshCount : 0
      }
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(payload)) } catch (e) {}
      refreshResumeButton()
    }

    function clearRunSave() {
      try { localStorage.removeItem(SAVE_KEY) } catch (e) {}
      refreshResumeButton()
    }

    function loadSavedRunData() {
      try {
        var raw = localStorage.getItem(SAVE_KEY)
        if (!raw) return null
        var d = JSON.parse(raw)
        if (!d || d.saveVersion !== SAVE_VERSION || !CHARS[d.charId] || typeof d.stageNum !== 'number' || d.stageNum < 1) return null
        return d
      } catch (e) { return null }
    }

    function refreshResumeButton() {
      var ck = loadSavedRunData()
      if (!ck) { elResumeBtn.hidden = true; return }
      var stageTag = ck.stageNum > 20 ? '无尽星海' : ('STAGE ' + pad2(ck.stageNum) + (ck.inShop ? ' 商店' : ''))
      elResumeBtn.textContent = '继续上次演出（' + stageTag + ' · ' + CHARS[ck.charId].name + '）'
      elResumeBtn.hidden = false
    }

    /* =====================================================================
       敌人生成与数值平衡（第 1 关普怪 2~3 普攻阵亡，满血抗 5~6 次碰撞）
       ===================================================================== */
    function makeEnemy(def, hpScale, spdScale, isHard) {
      var hs = hpScale || 1, ss = spdScale || 1
      if (def.type === 'slime') return { type: 'slime', x: def.x, y: def.y, vx: 0, vy: 0, r: 15, hp: Math.round(62 * hs), maxHp: Math.round(62 * hs), speed: 112 * ss, score: 38, xp: 8, gold: 2, aiTimer: 0.4 + Math.random() * 0.5, state: 'idle', flash: 0, slowTimer: 0 }
      if (def.type === 'bat') return { type: 'bat', x: def.x, y: def.y, vx: 0, vy: 0, r: 12, hp: Math.round(38 * hs), maxHp: Math.round(38 * hs), speed: 156 * ss, score: 34, xp: 6, gold: 1, phase: Math.random() * Math.PI * 2, state: 'fly', flash: 0, slowTimer: 0 }
      if (def.type === 'goblin') return { type: 'goblin', x: def.x, y: def.y, vx: 0, vy: 0, r: 14, hp: Math.round(68 * hs), maxHp: Math.round(68 * hs), speed: 132 * ss, score: 48, xp: 10, gold: 2, strafeDir: Math.random() < 0.5 ? 1 : -1, aiTimer: 0.75 + Math.random() * 0.5, state: 'raid', flash: 0, slowTimer: 0 }
      if (def.type === 'mini') return { type: 'mini', x: def.x, y: def.y, vx: 0, vy: 0, r: 10, hp: Math.round(36 * hs), maxHp: Math.round(36 * hs), speed: 148 * ss, score: 22, xp: 5, gold: 1, aiTimer: 0.3, state: 'idle', flash: 0, slowTimer: 0 }
      if (def.type === 'skeleton') return { type: 'skeleton', x: def.x, y: def.y, vx: 0, vy: 0, r: 15, hp: Math.round(64 * hs), maxHp: Math.round(64 * hs), speed: 94 * ss, score: 66, xp: 12, gold: 3, aiTimer: 1.45 + Math.random() * 0.6, state: 'aim', flash: 0, slowTimer: 0 }
      if (def.type === 'wisp') return { type: 'wisp', x: def.x, y: def.y, vx: 0, vy: 0, r: 15, hp: Math.round(62 * hs), maxHp: Math.round(62 * hs), speed: 96 * ss, score: 66, xp: 12, gold: 3, aiTimer: 1.55 + Math.random() * 0.55, state: 'float', flash: 0, slowTimer: 0 }
      if (def.type === 'knight') return { type: 'knight', x: def.x, y: def.y, vx: 0, vy: 0, r: 20, hp: Math.round(148 * hs), maxHp: Math.round(148 * hs), speed: 88 * ss, score: 110, xp: 18, gold: 4, aiTimer: 1.9 + Math.random() * 0.8, aimAng: 0, dashTimer: 0, state: 'march', flash: 0, slowTimer: 0 }
      if (def.type === 'stalker') return { type: 'stalker', x: def.x, y: def.y, vx: 0, vy: 0, r: 16, hp: Math.round(92 * hs), maxHp: Math.round(92 * hs), speed: 134 * ss, score: 92, xp: 15, gold: 3, aiTimer: 1.0 + Math.random() * 0.5, state: 'chase', aimAng: 0, dashTimer: 0, flash: 0, slowTimer: 0 }
      if (def.type === 'bomber') return { type: 'bomber', x: def.x, y: def.y, vx: 0, vy: 0, r: 15, hp: Math.round(76 * hs), maxHp: Math.round(76 * hs), speed: 142 * ss, score: 94, xp: 15, gold: 3, fuse: 0, state: 'rush', flash: 0, slowTimer: 0 }
      if (def.type === 'splitter') return { type: 'splitter', x: def.x, y: def.y, vx: 0, vy: 0, r: 19, hp: Math.round(118 * hs), maxHp: Math.round(118 * hs), speed: 108 * ss, score: 102, xp: 18, gold: 4, aiTimer: 0.9, state: 'rush', flash: 0, slowTimer: 0 }
      if (def.type === 'mage') return { type: 'mage', x: def.x, y: def.y, vx: 0, vy: 0, r: 17, hp: Math.round(96 * hs), maxHp: Math.round(96 * hs), speed: 86 * ss, score: 118, xp: 20, gold: 4, aiTimer: 1.9 + Math.random() * 0.6, castIdx: 0, state: 'cast', flash: 0, slowTimer: 0 }
      if (def.type === 'turret') return { type: 'turret', x: def.x, y: def.y, vx: 0, vy: 0, r: 20, hp: Math.round(142 * hs), maxHp: Math.round(142 * hs), speed: 74 * ss, score: 124, xp: 22, gold: 5, aiTimer: 1.6 + Math.random() * 0.5, rot: Math.random() * Math.PI, state: 'enter', flash: 0, slowTimer: 0 }
      if (def.type === 'golem') return { type: 'golem', x: def.x, y: def.y, vx: 0, vy: 0, r: 25, hp: Math.round(235 * hs), maxHp: Math.round(235 * hs), speed: 76 * ss, score: 180, xp: 30, gold: 7, aiTimer: 2.3 + Math.random() * 0.8, state: 'march', flash: 0, slowTimer: 0 }
      if (def.type === 'midboss') return { type: 'midboss', name: isHard ? '深渊失谐双子骑' : '守门者 失谐龙骑', x: def.x, y: def.y, vx: 0, vy: 0, r: 32, hp: Math.round(640 * hs), maxHp: Math.round(640 * hs), speed: 126 * ss, score: 560, xp: 85, gold: 28, aiTimer: 0.95, state: 'chase', aimAng: 0, dashTimer: 0, pattern: 0, flash: 0, slowTimer: 0 }
      return { type: 'boss', name: isHard ? '深渊终章 狂想魔王' : '终幕 星海魔王', x: def.x, y: def.y, vx: 0, vy: 0, r: 38, hp: Math.round(1120 * hs), maxHp: Math.round(1120 * hs), speed: 130 * ss, score: 1120, xp: 140, gold: 45, aiTimer: 0.9, state: 'chase', aimAng: 0, dashTimer: 0, pattern: 0, phase2: false, flash: 0, slowTimer: 0 }
    }

    function getCurrentScales() {
      var isHard = stageNum > 10
      var stageBase = stageNum <= 10
        ? (1 + (stageNum - 1) * 0.14)
        : stageNum <= 20
          ? (2.4 + (stageNum - 11) * 0.22)
          : (4.6 + endlessElapsed * 0.04)
      var timeRamp = 1 + Math.min(0.25, (stageElapsed / 42) * 0.20)
      var lvFactor = player ? (1 + Math.max(0, player.level - 1) * 0.022) : 1
      var hpScale = stageBase * timeRamp * lvFactor
      var spdBase = stageNum <= 10 ? (1 + (stageNum - 1) * 0.015) : (stageNum <= 20 ? 1.15 : 1.2)
      var spdScale = Math.min(1.42, spdBase + stageElapsed * 0.0014 + (stageNum > 20 ? endlessElapsed * 0.0006 : 0))
      var dmgScale = stageNum <= 10
        ? (1 + (stageNum - 1) * 0.04)
        : stageNum <= 20
          ? (1.38 + (stageNum - 11) * 0.05)
          : (1.92 + endlessElapsed * 0.0045)
      return { hpScale: hpScale, spdScale: spdScale, dmgScale: dmgScale, isHard: isHard }
    }

    /* 强制在可移动场地边界外侧生成所有普通怪物，杜绝场内或玩家脸上凭空刷怪 */
    function pickSpawnPos() {
      var px = player ? player.x : CENTER_X
      var py = player ? player.y : CENTER_Y
      for (var tries = 0; tries < 24; tries++) {
        var side
        if (Math.random() < 0.65) {
          var cand = []
          if (py - PLAY_MIN_Y < PLAY_H * 0.68) cand.push(0)
          if (PLAY_MAX_Y - py < PLAY_H * 0.68) cand.push(1)
          if (px - PLAY_MIN_X < PLAY_W * 0.68) cand.push(2)
          if (PLAY_MAX_X - px < PLAY_W * 0.68) cand.push(3)
          side = cand.length ? cand[Math.floor(Math.random() * cand.length)] : Math.floor(Math.random() * 4)
        } else {
          side = Math.floor(Math.random() * 4)
        }
        var out = 48 + Math.random() * 96
        var x, y
        if (side === 0) {
          x = clamp(px + (Math.random() - 0.5) * 960, PLAY_MIN_X + 24, PLAY_MAX_X - 24)
          y = PLAY_MIN_Y - out
        } else if (side === 1) {
          x = clamp(px + (Math.random() - 0.5) * 960, PLAY_MIN_X + 24, PLAY_MAX_X - 24)
          y = PLAY_MAX_Y + out
        } else if (side === 2) {
          x = PLAY_MIN_X - out
          y = clamp(py + (Math.random() - 0.5) * 720, PLAY_MIN_Y + 24, PLAY_MAX_Y - 24)
        } else {
          x = PLAY_MAX_X + out
          y = clamp(py + (Math.random() - 0.5) * 720, PLAY_MIN_Y + 24, PLAY_MAX_Y - 24)
        }
        if (hypot(x - px, y - py) < 220) continue
        return { x: clamp(x, 42, WORLD_W - 42), y: clamp(y, 42, WORLD_H - 42) }
      }
      return { x: PLAY_MIN_X - 72, y: CENTER_Y }
    }

    /* 强制 1.0 秒刷怪红叉预警 */
    function queueSpawn(type, pos) {
      var p = pos || pickSpawnPos()
      spawnRifts.push({
        type: type,
        x: clamp(p.x, 42, WORLD_W - 42),
        y: clamp(p.y, 42, WORLD_H - 42),
        timer: 1.0,
        maxTimer: 1.0
      })
    }

    function spawnRandomBatch(forceCount) {
      if (!curTpl || stagePhase !== 'combat') return
      var isEndless = stageNum > 20, isHard = stageNum > 10 && stageNum <= 20
      var cap
      if (isEndless) {
        // 无尽模式怪量递减增幅，防卡顿
        cap = Math.min(136, 94 + Math.floor(24 * Math.log1p(endlessElapsed / 45)))
      } else {
        cap = curTpl.maxAlive + Math.min(14, Math.floor(stageElapsed / 6)) + (isHard ? 12 : 0)
      }
      if (enemies.length + spawnRifts.length >= cap) return
      var maxB = curTpl.batchMax + (stageElapsed > 16 ? 2 : 0) + (isHard ? 2 : isEndless ? 3 : 0)
      var count = forceCount || (3 + Math.floor(Math.random() * maxB))
      var pool = curTpl.pool
      for (var i = 0; i < count; i++) {
        if (enemies.length + spawnRifts.length >= cap) break
        var type = pool[Math.floor(Math.random() * pool.length)]
        var basePos = pickSpawnPos()
        if (type === 'bat') {
          for (var b = 0; b < 3 && enemies.length + spawnRifts.length < cap; b++) {
            queueSpawn('bat', { x: basePos.x + (Math.random() - 0.5) * 68, y: basePos.y + (Math.random() - 0.5) * 68 })
          }
        } else {
          queueSpawn(type, basePos)
        }
      }
    }

    function spawnBossForStage() {
      if (bossSpawned) return
      bossSpawned = true
      audio.setBgmScene('boss')
      var sc = getCurrentScales()
      if (stageNum === 15) {
        var p1 = { x: PLAY_MIN_X + 80, y: CENTER_Y - 120 }, p2 = { x: PLAY_MAX_X - 80, y: CENTER_Y + 120 }
        enemies.push(makeEnemy({ type: 'midboss', x: p1.x, y: p1.y }, sc.hpScale * 0.82, sc.spdScale, true))
        enemies.push(makeEnemy({ type: 'midboss', x: p2.x, y: p2.y }, sc.hpScale * 0.82, sc.spdScale, true))
        blasts.push({ x: p1.x, y: p1.y, r: 120, color: '#ff1755', life: 0.45, maxLife: 0.45 })
        blasts.push({ x: p2.x, y: p2.y, r: 120, color: '#ff1755', life: 0.45, maxLife: 0.45 })
      } else {
        var bType = curTpl.bossType || 'midboss'
        var bp = pickSpawnPos()
        enemies.push(makeEnemy({ type: bType, x: bp.x, y: bp.y }, sc.hpScale, sc.spdScale, sc.isHard))
        blasts.push({ x: bp.x, y: bp.y, r: 145, color: '#ff1755', life: 0.5, maxLife: 0.5 })
      }
      shake = Math.max(shake, 11)
      showStageIntroBanner('WARNING · BOSS', curTpl.name + ' 降临舞台！', 2.0)
      updateBossBar()
      updateTimerHud()
    }

    function buildEndlessTemplate() {
      return {
        name: '无尽星海',
        spawnInterval: 0.52, batchMax: 9, maxAlive: 96,
        pool: ['slime', 'bat', 'goblin', 'knight', 'knight', 'stalker', 'stalker', 'bomber', 'splitter', 'golem', 'skeleton', 'mage'],
        pillars: [
          { x: CENTER_X - 440, y: CENTER_Y - 220, w: 54, h: 54 },
          { x: CENTER_X + 386, y: CENTER_Y - 220, w: 54, h: 54 },
          { x: CENTER_X - 440, y: CENTER_Y + 166, w: 54, h: 54 },
          { x: CENTER_X + 386, y: CENTER_Y + 166, w: 54, h: 54 }
        ],
        hazards: 2
      }
    }

    function showStageIntroBanner(title, sub, dur) {
      if (!elStageIntro) return
      elIntroStageText.textContent = title
      elIntroSubText.textContent = sub || ''
      elStageIntro.hidden = false
      stageIntroTimer = dur || 1.5
    }

    function loadStage(num) {
      stageNum = num
      var isEndless = stageNum > 20, isHard = stageNum > 10 && stageNum <= 20
      curTpl = isEndless ? buildEndlessTemplate() : STAGE_TEMPLATES[(stageNum - 1) % 10]
      pillars = curTpl.pillars.slice()
      hazardLevel = curTpl.hazards + (isHard ? 1 : 0); hazardTimer = 3.0

      projectiles = []; slashes = []; blasts = []; bolts = []; decals = []
      hazards = []; pianoZones = []; soundPillars = []; critScars = []; spotlights = []; laserBeams = []
      delayedActions = []; pickups = []; xpGems = []; goldCoins = []; spawnRifts = []
      enemies = []; particles = []; sparks = []; floatTexts = []; ghosts = []; lockedTarget = null

      stagePhase = 'combat'
      pendingStageClear = false
      clearWave = null; shopEntity = null; clearDelayTimer = 0; clearBannerTimer = 0
      if (elClearBanner) elClearBanner.hidden = true
      if (elNextStageBar) elNextStageBar.hidden = true
      if (elShopOverlay) elShopOverlay.hidden = true

      stageDamaged = false; stageMagnetDropped = false; clearSlowmoTimer = 0
      bossSpawned = false; stageElapsed = 0; regenTimer = 5.0
      endlessElapsed = 0; endlessBossTimer = 45; endlessHealTimer = 60
      stageTimer = isEndless ? 9999 : (curTpl.bossType ? (curTpl.vanguardDuration || 14) : (curTpl.duration || 36))
      spawnTimer = 0.35

      player.x = CENTER_X; player.y = CENTER_Y + 70; player.vx = 0; player.vy = 0; player.dashTime = 0
      camX = clamp(player.x - visW * 0.5, 0, Math.max(0, WORLD_W - visW))
      camY = clamp(player.y - visH * 0.5, 0, Math.max(0, WORLD_H - visH))

      /* 每关开局护盾补充（祥子基础月盾 + 祝福护盾 + 商店临时护盾） */
      var baseShield = (CHARS[player.charId].shield || 0) + boonStack('aegis') * 22
      if (player.shield < baseShield) player.shield = baseShield
      if (gearBonuses.nextTempShield > 0) {
        player.shield = Math.max(player.shield, baseShield + gearBonuses.nextTempShield)
        gearBonuses.nextTempShield = 0
      }

      renderVitals()
      renderRelicGrid()
      updateBossBar()

      var sc = getScene(stageNum)
      elModeTag.textContent = isEndless ? '无尽' : (isHard ? '困难' : '普通')
      elModeTag.className = 'aq-mode-tag' + (isEndless ? ' is-endless' : isHard ? ' is-hard' : '')
      elStageNum.textContent = isEndless ? '∞' : (stageNum + '/' + (isHard ? '20' : '10'))
      elStageName.textContent = sc.name + ' · ' + curTpl.name
      if (elBanner) elBanner.textContent = isEndless ? '无尽星海开启：坚持越久倍率越高' : ('STAGE ' + pad2(stageNum) + ' · ' + curTpl.name)

      audio.setBgmScene(isEndless ? 'boss' : 'battle')
      showStageIntroBanner(isEndless ? 'ENDLESS STAGE' : ('STAGE ' + pad2(stageNum)), sc.name + ' · ' + curTpl.name, 1.55)

      /* 初始场外第一波（严格从边界外进场） */
      spawnRandomBatch(curTpl.initBatch || 10)
      updateTimerHud()
      saveRunState(false, stageNum)
    }

    function initPlayer(charId) {
      var ch = CHARS[charId] || CHARS.anon
      applyCharTheme(ch.id)
      ultWasReady = false
      player = {
        charId: ch.id, x: CENTER_X, y: CENTER_Y + 70, vx: 0, vy: 0, r: 15,
        hp: ch.hp, maxHp: ch.hp, shield: ch.shield, energy: 15,
        level: 1, xp: 0, xpNeed: xpToNext(1),
        aim: -Math.PI * 0.5, walkPhase: 0, facing: 1,
        invuln: 0, hurtTimer: 0, dashTime: 0, dashCd: 0, dashMaxCd: 0.72, dashDx: 0, dashDy: 0,
        atkCd: 0, atkAnim: 0, combo: 0, comboReset: 0,
        // 实体武器动画状态
        weaponTimer: 0, weaponDur: 0.24, weaponFrom: 0, weaponTo: 0, weaponSpinDir: 1,
        weaponTrail: [],
        bowDraw: 0, bowRecoil: 0, bowAura: 0,
        staffLift: 0, pianoOrbitAng: 0,
        ultSpinTimer: 0, mutsumiUltBowTimer: 0, mutsumiUltBuff: 0, sakikoUltTimer: 0
      }
    }

    function resetRunData() {
      score = 0; gold = 0; kills = 0; runElapsed = 0
      lifestealCd = 0; regenTimer = 5.0; killHealProgress = 0; pendingStageClear = false
      boons = {}; relics = []; pendingLevelUps = 0
      gearBonuses = {
        dmgBonus: 0, atkSpdBonus: 0, moveBonus: 0, critBonus: 0, critDmgBonus: 0,
        chargeBonus: 0, pickupRange: 0, nextTempShield: 0,
        lifestealBonus: 0, killHealBonus: 0, regenBonus: 0
      }
      damageStats = { basic: 0, ult: 0, other: 0 }
      shopLockedMemory = [null, null, null, null]
      shopRefreshCount = 0
      weaponTimers = { reverb: 0, spotlight: 0, arc: 0, amp: 0, keys: 0, laser: 0, vinylWave: 0 }
    }

    function startNewRun(charId) {
      audio.unlock()
      clearRunSave()
      selectedCharId = charId || selectedCharId
      resetRunData()
      if (elScore) elScore.textContent = '0'
      initPlayer(selectedCharId)
      renderVitals(); renderRelicGrid()
      state = 'playing'
      elStartOverlay.hidden = true; elEndOverlay.hidden = true; elMileOverlay.hidden = true
      elBoonOverlay.hidden = true; elShopOverlay.hidden = true; elPauseModal.hidden = true
      loadStage(1)
    }

    function resumeSavedRun() {
      audio.unlock()
      var ck = loadSavedRunData()
      if (!ck) return
      selectedCharId = ck.charId
      resetRunData()
      score = ck.score || 0; gold = ck.gold || 0; kills = ck.kills || 0; runElapsed = ck.runElapsed || 0
      boons = ck.boons ? Object.assign({}, ck.boons) : {}
      relics = Array.isArray(ck.relics) ? ck.relics.map(function (r) { return { id: r.id, lv: r.lv || 1 } }) : []
      if (ck.gearBonuses) gearBonuses = Object.assign(gearBonuses, ck.gearBonuses)
      if (ck.damageStats) damageStats = Object.assign(damageStats, ck.damageStats)
      if (Array.isArray(ck.shopLockedMemory) && ck.shopLockedMemory.length === 4) {
        shopLockedMemory = ck.shopLockedMemory.map(function (it) { return it ? Object.assign({}, it) : null })
      }
      if (elScore) elScore.textContent = String(score)
      initPlayer(ck.charId)
      player.maxHp = ck.maxHp || player.maxHp
      player.hp = clamp(ck.hp || player.maxHp, 1, player.maxHp)
      player.shield = ck.shield || 0
      player.energy = ck.energy || 0
      player.level = ck.level || 1
      player.xp = ck.xp || 0
      player.xpNeed = xpToNext(player.level)
      ultWasReady = player.energy >= 100
      renderVitals(); renderRelicGrid()
      elStartOverlay.hidden = true; elEndOverlay.hidden = true; elMileOverlay.hidden = true
      elBoonOverlay.hidden = true; elPauseModal.hidden = true

      if (ck.inShop) {
        // 直接无缝恢复到上次保存的幕间商店状态
        stageNum = ck.stageNum
        var isEndless = stageNum > 20, isHard = stageNum > 10 && stageNum <= 20
        curTpl = isEndless ? buildEndlessTemplate() : STAGE_TEMPLATES[(stageNum - 1) % 10]
        pillars = curTpl.pillars.slice()
        projectiles = []; slashes = []; blasts = []; bolts = []; decals = []
        hazards = []; pianoZones = []; soundPillars = []; critScars = []; spotlights = []; laserBeams = []
        delayedActions = []; pickups = []; xpGems = []; goldCoins = []; spawnRifts = []
        enemies = []; particles = []; sparks = []; floatTexts = []; ghosts = []; lockedTarget = null
        stagePhase = 'intermission'
        player.x = CENTER_X; player.y = CENTER_Y + 132
        camX = clamp(player.x - visW * 0.5, 0, Math.max(0, WORLD_W - visW))
        camY = clamp(player.y - visH * 0.5, 0, Math.max(0, WORLD_H - visH))
        shopRefreshCount = ck.shopRefreshCount || 0
        if (Array.isArray(ck.shopItems) && ck.shopItems.length === 4 && ck.shopItems.every(Boolean)) {
          shopItems = ck.shopItems.map(function (it) { return Object.assign({}, it) })
        } else {
          rollShopInventory(false)
        }
        shopEntity = {
          x: CENTER_X, y: CENTER_Y,
          dropY: 0, dropVel: 0, landed: true, bounceScaleY: 1,
          beamLife: 0, active: true, insideLock: true
        }
        var sc = getScene(stageNum)
        elModeTag.textContent = isEndless ? '无尽' : (isHard ? '困难' : '普通')
        elModeTag.className = 'aq-mode-tag' + (isEndless ? ' is-endless' : isHard ? ' is-hard' : '')
        elStageNum.textContent = isEndless ? '∞' : (stageNum + '/' + (isHard ? '20' : '10'))
        elStageName.textContent = sc.name + ' · ' + curTpl.name
        audio.setBgmScene('lobby')
        updateBossBar()
        updateTimerHud()
        openShopModal()
      } else {
        state = 'playing'
        loadStage(ck.stageNum)
      }
    }

    function updateBossBar() {
      var boss = null, totalHp = 0, totalMax = 0, count = 0
      for (var i = 0; i < enemies.length; i++) {
        if (enemies[i].type === 'boss' || enemies[i].type === 'midboss') {
          if (!boss) boss = enemies[i]
          totalHp += Math.max(0, enemies[i].hp); totalMax += enemies[i].maxHp; count++
        }
      }
      if (!boss) { elBossBar.hidden = true; return }
      elBossBar.hidden = false
      elBossName.textContent = count > 1 ? (boss.name + ' x' + count) : boss.name
      var pct = Math.max(0, Math.round((totalHp / totalMax) * 100))
      elBossHpText.textContent = pct + '%'
      elBossFill.style.width = pct + '%'
    }

    function resolveWorldCollision(ent, isPlayer) {
      if (isPlayer) {
        ent.x = clamp(ent.x, PLAY_MIN_X + ent.r, PLAY_MAX_X - ent.r)
        ent.y = clamp(ent.y, PLAY_MIN_Y + ent.r, PLAY_MAX_Y - ent.r)
      } else {
        ent.x = clamp(ent.x, 36 + ent.r, WORLD_W - 36 - ent.r)
        ent.y = clamp(ent.y, 36 + ent.r, WORLD_H - 36 - ent.r)
      }
      for (var i = 0; i < pillars.length; i++) {
        var p = pillars[i], cx = clamp(ent.x, p.x, p.x + p.w), cy = clamp(ent.y, p.y, p.y + p.h)
        var dx = ent.x - cx, dy = ent.y - cy, d2 = dx * dx + dy * dy
        if (d2 < ent.r * ent.r) { var d = Math.sqrt(d2) || 0.001; ent.x += (dx / d) * (ent.r - d); ent.y += (dy / d) * (ent.r - d) }
      }
    }

    function pointHitsPillar(x, y, r) {
      if (x - r < 24 || x + r > WORLD_W - 24 || y - r < 24 || y + r > WORLD_H - 24) return true
      for (var i = 0; i < pillars.length; i++) {
        var p = pillars[i], cx = clamp(x, p.x, p.x + p.w), cy = clamp(y, p.y, p.y + p.h)
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true
      }
      return false
    }

    function addBolt(x1, y1, x2, y2, color, width) {
      bolts.push({ pts: makeLightningPoints(x1, y1, x2, y2, 7, 24), color: color || '#8ee4ff', width: width || 3.8, life: 0.22, maxLife: 0.22 })
    }

    /* =====================================================================
       掉落物（经验星屑 + 金币 + 硬核全图磁铁 + 血包保底与上限）
       ===================================================================== */
    function dropXpGem(x, y, amount, isBig) {
      var gx = clamp(x, PLAY_MIN_X + 20, PLAY_MAX_X - 20)
      var gy = clamp(y, PLAY_MIN_Y + 20, PLAY_MAX_Y - 20)
      var ang = Math.random() * Math.PI * 2, spd = 34 + Math.random() * 54
      xpGems.push({ x: gx, y: gy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, xp: amount, big: !!isBig, life: 45, magnet: false })
      if (xpGems.length > 260) {
        // 合并旧星屑防过多对象卡顿
        xpGems[1].xp += xpGems[0].xp
        xpGems.shift()
      }
    }

    function dropGoldCoin(x, y, val) {
      var gx = clamp(x, PLAY_MIN_X + 20, PLAY_MAX_X - 20)
      var gy = clamp(y, PLAY_MIN_Y + 20, PLAY_MAX_Y - 20)
      var ang = Math.random() * Math.PI * 2, spd = 38 + Math.random() * 62
      goldCoins.push({ x: gx, y: gy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, val: val || 1, life: 45, magnet: false })
      if (goldCoins.length > 220) {
        goldCoins[1].val += goldCoins[0].val
        goldCoins.shift()
      }
    }

    function countPickups(type) {
      var c = 0
      for (var i = 0; i < pickups.length; i++) if (pickups[i].type === type) c++
      return c
    }

    function maybeDropSpecialItem(x, y, isBoss) {
      var px = clamp(x, PLAY_MIN_X + 28, PLAY_MAX_X - 28)
      var py = clamp(y, PLAY_MIN_Y + 28, PLAY_MAX_Y - 28)
      var magCount = countPickups('magnet')
      var heartCount = countPickups('heart')

      // 轻量磁铁保底：非无尽限时关最后 15 秒尚未掉过磁铁，大幅抬升磁铁权重
      if (!stageMagnetDropped && magCount < 2 && stageNum <= 20 && curTpl && !curTpl.bossType && stageTimer <= 15) {
        if (Math.random() < 0.24) {
          stageMagnetDropped = true
          pickups.push({ type: 'magnet', x: px, y: py, life: 36 })
          return
        }
      }

      if (isBoss) {
        if (heartCount < 3) pickups.push({ type: 'heart', x: px - 18, y: py, life: 36 })
        if (magCount < 2) { stageMagnetDropped = true; pickups.push({ type: 'magnet', x: px + 18, y: py, life: 36 }) }
        return
      }

      // 基础掉率 1.8%，随关卡缓慢递减，最低 0.5%；血量低于 40% 时提升血包掉落权重
      var hpRatio = player ? (player.hp / Math.max(1, player.maxHp)) : 1
      var criticalLowHp = hpRatio < 0.40
      var rate = Math.max(0.005, 0.018 - (stageNum - 1) * 0.0008) * (criticalLowHp ? 1.48 : 1.0)
      if (Math.random() > rate) return

      var wantHeart = criticalLowHp ? (Math.random() < 0.78) : (hpRatio < 0.72 ? (Math.random() < 0.58) : (Math.random() < 0.42))
      if (wantHeart && heartCount < 3) {
        pickups.push({ type: 'heart', x: px, y: py, life: 36 })
      } else if (magCount < 2) {
        stageMagnetDropped = true
        pickups.push({ type: 'magnet', x: px, y: py, life: 36 })
      } else if (heartCount < 3) {
        pickups.push({ type: 'heart', x: px, y: py, life: 36 })
      }
    }

    function triggerGlobalMagnet() {
      audio.magnet()
      blasts.push({ x: player.x, y: player.y, r: 220, color: '#6df2ff', life: 0.42, maxLife: 0.42, rune: true })
      floatTexts.push({ x: player.x, y: player.y - 34, text: '全图磁铁激活！', color: '#7cf2ec', life: 1.3, maxLife: 1.3 })
      for (var i = 0; i < xpGems.length; i++) xpGems[i].magnet = true
      for (var j = 0; j < goldCoins.length; j++) goldCoins[j].magnet = true
    }

    /* =====================================================================
       伤害结算、暴击特效与受击无敌帧
       ===================================================================== */
    function damageEnemy(e, idx, rawDmg, kx, ky, forceCrit, sourceKey) {
      if (!enemies[idx] || enemies[idx] !== e) { idx = enemies.indexOf(e); if (idx === -1) return }
      var st = getStats()
      var isCrit = forceCrit || Math.random() < st.critRate
      var dmg = Math.max(1, Math.round(rawDmg * st.dmgMul * (isCrit ? st.critDmg : 1)))
      e.hp -= dmg
      e.flash = 0.10
      recordDamage(sourceKey || 'basic', dmg)

      var knockMul = (e.type === 'boss' || e.type === 'midboss' || e.type === 'turret' || e.type === 'golem') ? 0.14 : (e.type === 'knight' ? 0.35 : 1)
      e.vx += (kx || 0) * knockMul; e.vy += (ky || 0) * knockMul
      if (isCrit) {
        audio.crit()
        // 若叶睦暴击「断弦」绿白十字斩痕
        if (player && player.charId === 'mutsumi' && (sourceKey === 'basic' || sourceKey === 'ult')) {
          critScars.push({ x: e.x, y: e.y, r: Math.max(22, e.r * 1.45), ang: (Math.random() - 0.5) * 0.5, life: 0.24, maxLife: 0.24 })
        }
      } else {
        audio.hit()
      }

      /* 共鸣吸血：普攻或武装命中概率回 1~2 血（0.3s 冷却防后期锁血无敌） */
      if (st.lifestealStacks > 0 && lifestealCd <= 0 && player.hp < player.maxHp) {
        var lsChance = Math.min(0.48, 0.16 + (st.lifestealStacks - 1) * 0.08)
        if (Math.random() < lsChance) {
          lifestealCd = 0.30
          var lsHeal = st.lifestealStacks >= 2 ? 2 : 1
          player.hp = Math.min(player.maxHp, player.hp + lsHeal)
          renderVitals()
          if (floatTexts.length < 36) {
            floatTexts.push({ x: player.x, y: player.y - 26, text: '+' + lsHeal + ' 吸血', color: '#7cf5a8', life: 0.65, maxLife: 0.65 })
          }
        }
      }

      if (floatTexts.length < 36) {
        floatTexts.push({ x: e.x + (Math.random() - 0.5) * 14, y: e.y - e.r - 4, text: isCrit ? (dmg + '!') : String(dmg), color: isCrit ? '#ffe596' : '#fff0f6', life: 0.5, maxLife: 0.5 })
      }
      spawnSparks(e.x, e.y, isCrit ? '#ffe596' : CHARS[player.charId].accent, isCrit ? 6 : 3, Math.atan2(ky || 0, kx || 1))

      var curIdx = enemies.indexOf(e)
      if (curIdx !== -1 && e.hp <= 0) {
        var ex = e.x, ey = e.y, er = e.r, etype = e.type, expAmt = e.xp || 8, gVal = e.gold || 1
        enemies.splice(curIdx, 1)
        kills++
        addScore(e.score, ex, ey)
        addDecal(ex, ey, er * 1.25, '#ff3565', 1.5, false)
        spawnSparks(ex, ey, '#ffe596', etype === 'boss' ? 14 : 5)
        spawnParticles(ex, ey, '#d6c2ff', etype === 'boss' ? 18 : 5, 1.2)
        if (etype === 'boss' || etype === 'midboss') shake = Math.max(shake, 12)

        /* 掉落星屑与金币 */
        if (etype === 'boss' || etype === 'midboss') {
          for (var gx = 0; gx < 5; gx++) dropXpGem(ex, ey, Math.round(expAmt / 5), true)
          for (var gc = 0; gc < 8; gc++) dropGoldCoin(ex, ey, Math.max(2, Math.round(gVal / 8)))
          maybeDropSpecialItem(ex, ey, true)
        } else {
          dropXpGem(ex, ey, expAmt, expAmt >= 20)
          if (Math.random() < 0.72) dropGoldCoin(ex, ey, gVal)
          maybeDropSpecialItem(ex, ey, false)
        }

        if (etype === 'splitter') {
          var sc = getCurrentScales()
          enemies.push(makeEnemy({ type: 'mini', x: ex - 16, y: ey }, sc.hpScale, sc.spdScale, sc.isHard))
          enemies.push(makeEnemy({ type: 'mini', x: ex + 16, y: ey }, sc.hpScale, sc.spdScale, sc.isHard))
        } else if (etype === 'bomber') {
          hazards.push({ x: ex, y: ey, r: 58, timer: 0.78, maxTimer: 0.78 })
        }

        /* 余韵汲取：每累计击杀 15 名敌人回复 5 点生命 */
        if (st.killHealStacks > 0) {
          killHealProgress++
          if (killHealProgress >= 15) {
            killHealProgress = 0
            if (player.hp < player.maxHp) {
              var kHeal = 5 * st.killHealStacks
              player.hp = Math.min(player.maxHp, player.hp + kHeal)
              renderVitals()
              floatTexts.push({ x: player.x, y: player.y - 26, text: '余韵 +' + kHeal + ' HP', color: '#86efb0', life: 0.9, maxLife: 0.9 })
            }
          }
        }

        /* 首领关击杀全首领：标记延后到本帧安全边界触发过关（彻底根除循环内清空数组导致的第 5 关卡死！） */
        if (stageNum <= 20 && curTpl && curTpl.bossType && bossSpawned && stagePhase === 'combat' && !pendingStageClear) {
          var hasBoss = false
          for (var bi0 = 0; bi0 < enemies.length; bi0++) {
            if (enemies[bi0].type === 'boss' || enemies[bi0].type === 'midboss') { hasBoss = true; break }
          }
          if (!hasBoss) pendingStageClear = true
        }
      }
      updateBossBar()
    }

    function damagePlayer(fromX, fromY, rawAmt) {
      if (!player || player.invuln > 0 || state !== 'playing' || stagePhase !== 'combat') return
      // 爱音大招旋风期间免疫碰撞伤害
      if (player.ultSpinTimer > 0) return

      var baseDmg = rawAmt || 16
      var dmg = Math.round(baseDmg * getCurrentScales().dmgScale)
      // 0.6 秒无敌帧 + 角色闪烁 + 屏幕边缘红光
      player.invuln = 0.60
      player.hurtTimer = 0.34
      hurtVignette = 0.38
      stageDamaged = true
      shake = Math.max(shake, 8)
      hitstop = 0.036

      var dx = player.x - fromX, dy = player.y - fromY, d = hypot(dx, dy) || 1
      player.vx = (dx / d) * 240; player.vy = (dy / d) * 240

      var hadShield = player.shield > 0
      if (hadShield) {
        var absorbed = Math.min(player.shield, dmg)
        player.shield -= absorbed
        dmg -= absorbed
        audio.deflect()
        blasts.push({ x: player.x, y: player.y, r: 66, color: '#8ec5ff', life: 0.24, maxLife: 0.24 })
        floatTexts.push({ x: player.x, y: player.y - 24, text: '-' + absorbed + ' 盾', color: '#8ec5ff', life: 0.8, maxLife: 0.8 })

        /* 丰川祥子月盾破碎联动：琴键环自动外炸月光冲击波击退贴脸怪防暴毙 */
        if (player.shield <= 0 && player.charId === 'sakiko') {
          blasts.push({ x: player.x, y: player.y, r: 185, color: '#9cd6ff', life: 0.38, maxLife: 0.38, rune: true })
          addDecal(player.x, player.y, 120, '#8ec5ff', 1.8, true)
          floatTexts.push({ x: player.x, y: player.y - 38, text: '月盾爆裂震波！', color: '#b4e0ff', life: 1.1, maxLife: 1.1 })
          shake = Math.max(shake, 10)
          for (var sp = projectiles.length - 1; sp >= 0; sp--) {
            if (!projectiles[sp].fromPlayer && hypot(projectiles[sp].x - player.x, projectiles[sp].y - player.y) < 190) {
              projectiles.splice(sp, 1)
            }
          }
          for (var se = enemies.length - 1; se >= 0; se--) {
            var enS = enemies[se]
            if (!enS) continue
            var sd = hypot(enS.x - player.x, enS.y - player.y) || 1
            if (sd < 190 + enS.r) {
              var sAng = Math.atan2(enS.y - player.y, enS.x - player.x)
              enS.vx = Math.cos(sAng) * 520; enS.vy = Math.sin(sAng) * 520
              enS.slowTimer = Math.max(enS.slowTimer, 1.4)
              damageEnemy(enS, se, 32, Math.cos(sAng) * 320, Math.sin(sAng) * 320, false, 'other')
            }
          }
        }
        if (dmg <= 0) { renderVitals(); return }
      }

      player.hp -= dmg
      floatTexts.push({ x: player.x, y: player.y - 22, text: '-' + dmg, color: '#ff3a70', life: 0.85, maxLife: 0.85 })
      renderVitals(); audio.hurt(); spawnSparks(player.x, player.y, '#ff2a6d', 12)
      if (player.hp <= 0) showGameOver()
    }

    /* =====================================================================
       过关演出与地图中央幕间商店（移除星门）
       ===================================================================== */
    function triggerStageClear() {
      if (stagePhase !== 'combat') return
      stagePhase = 'clearing'
      clearSlowmoTimer = 0.30
      shake = Math.max(shake, 13)
      audio.stageClear()

      // 全屏星光冲击波：震碎所有残留怪 + 立即消散场上未拾取掉落物（不保留到商店，受粒子上限节流）
      clearWave = { x: player.x, y: player.y, r: 20, maxR: Math.max(visW, visH) * 0.95, life: 0.55, maxLife: 0.55 }
      spawnRifts = []
      hazards = []
      delayedActions = []
      projectiles = projectiles.filter(function (p) { return p.fromPlayer })

      var burstCap = Math.min(enemies.length, 14)
      for (var i = 0; i < burstCap; i++) {
        var rem = enemies[i]
        if (!rem) continue
        spawnParticles(rem.x, rem.y, '#a4d4ff', 3, 1.2)
        spawnSparks(rem.x, rem.y, '#ffe596', 2)
      }
      enemies = []
      xpGems = []
      goldCoins = []
      pickups = []
      updateBossBar()

      if (!stageDamaged) addScore(200, player.x, player.y - 28, '无伤演出 +200')

      // 斜向滑入 STAGE XX CLEAR! 横幅
      if (elClearBanner) {
        elClearStageText.textContent = 'STAGE ' + pad2(stageNum) + ' CLEAR!'
        elClearSubText.textContent = stageNum === 10
          ? '十幕演出达成！隐藏彩蛋已开启'
          : (stageNum === 20 ? '深渊 20 关制霸！即将开启无尽星海' : '星音器材店即将降临舞台中央')
        elClearBanner.hidden = false
        clearBannerTimer = 1.65
      }
      clearDelayTimer = 1.05
      updateTimerHud()
    }

    function spawnCenterShopEntity() {
      // 过关保底回复：自动回复 20% 最大生命值 + 绿色飘字反馈
      if (player) {
        var stageHeal = Math.max(1, Math.round(player.maxHp * 0.20))
        var actualHeal = Math.min(player.maxHp - player.hp, stageHeal)
        player.hp = Math.min(player.maxHp, player.hp + stageHeal)
        renderVitals()
        audio.heal()
        floatTexts.push({
          x: player.x, y: player.y - 34,
          text: '+' + (actualHeal > 0 ? actualHeal : stageHeal) + ' HP（过关回复）',
          color: '#7cf5a8', life: 1.4, maxLife: 1.4
        })
      }

      // 第 10 关通关里程碑优先弹出彩蛋与续关选择
      if (stageNum === 10) {
        mygoUnlocked = true
        try { localStorage.setItem(UNLOCK_KEY, '1') } catch (e) {}
        saveRunState(false, 11)
        state = 'milestone'
        elBossBar.hidden = true; elTimerPill.hidden = true
        if (elClearBanner) elClearBanner.hidden = true
        elMileScore.textContent = String(score)
        elMileBoons.textContent = 'LV ' + player.level
        elMileOverlay.hidden = false
        audio.ult()
        audio.setBgmScene('lobby')
        return
      }

      stagePhase = 'intermission'
      shopRefreshCount = 0
      rollShopInventory(false)

      shopEntity = {
        x: CENTER_X, y: CENTER_Y,
        dropY: -460, dropVel: 0, landed: false, bounceScaleY: 1,
        beamLife: 0.9, active: true, insideLock: false
      }
      audio.shopDrop()
      audio.setBgmScene('lobby')

      // 若玩家当时站在地图正中央，平滑推至交互光圈外缘防止误触秒开商店
      var dx = player.x - CENTER_X, dy = player.y - CENTER_Y, d = hypot(dx, dy)
      if (d < 118) {
        var ang = d < 1 ? Math.PI * 0.5 : Math.atan2(dy, dx)
        player.x = CENTER_X + Math.cos(ang) * 132
        player.y = CENTER_Y + Math.sin(ang) * 132
        player.vx = Math.cos(ang) * 160
        player.vy = Math.sin(ang) * 160
        shopEntity.insideLock = true
      }
      if (elNextStageBar) elNextStageBar.hidden = false
      updateTimerHud()
      // 过关进入幕间商店时立即自动存档
      saveRunState(true, stageNum)
    }

    /* ---- 幕间商店商品池生成与交互 ---- */
    function rollShopTier() {
      // 关卡越高，蓝/紫/金权重越高
      var s = Math.min(20, stageNum)
      var wGold = Math.min(24, 3 + s * 1.1)
      var wPurple = Math.min(34, 10 + s * 1.4)
      var wBlue = Math.min(40, 28 + s * 0.7)
      var wWhite = Math.max(18, 59 - s * 2.2)
      var total = wWhite + wBlue + wPurple + wGold
      var r = Math.random() * total
      if (r < wGold) return 'gold'
      if (r < wGold + wPurple) return 'purple'
      if (r < wGold + wPurple + wBlue) return 'blue'
      return 'white'
    }

    function makeWeaponShopCard(relic) {
      var lv = relicLv(relic.id)
      var nextLv = lv + 1
      var tier = nextLv >= 5 ? 'gold' : nextLv >= 4 ? 'purple' : (relic.rarity === 'legendary' ? 'gold' : relic.rarity === 'epic' ? 'purple' : 'blue')
      var price = Math.round((lv === 0 ? 38 : 34 + lv * 11) * (1 + (stageNum - 1) * 0.06))
      return {
        kind: 'weapon', id: relic.id, icon: relic.id, tier: tier,
        catLabel: lv === 0 ? '新武装' : ('升至 Lv.' + nextLv),
        name: relic.name,
        desc: relic.lvDesc[Math.min(nextLv - 1, relic.lvDesc.length - 1)],
        price: price, sold: false, locked: false
      }
    }

    function makeGearShopCard(gear, forcedTier) {
      var tier = forcedTier || gear.tier
      var mult = tier === 'gold' ? 1.55 : tier === 'purple' ? 1.3 : tier === 'blue' ? 1.15 : 1.0
      var price = Math.round(gear.basePrice * mult * (1 + (stageNum - 1) * 0.05))
      return {
        kind: 'gear', id: gear.id, icon: gear.icon, tier: tier,
        catLabel: '乐队器材', name: gear.name,
        desc: gear.desc, stat: gear.stat, val: gear.val * (tier === 'gold' && gear.stat !== 'allBonus' ? 1.35 : 1),
        price: price, sold: false, locked: false
      }
    }

    function makeSupplyShopCard(sup) {
      var price = Math.round(sup.basePrice * (1 + (stageNum - 1) * 0.04))
      return {
        kind: 'supply', id: sup.id, icon: sup.icon, tier: sup.tier,
        catLabel: '应急补给', name: sup.name, desc: sup.desc,
        supplyKind: sup.kind, val: sup.val,
        price: price, sold: false, locked: false
      }
    }

    function getAvailableRelicsForShop() {
      return RELICS.filter(function (r) {
        var lv = relicLv(r.id)
        if (lv >= MAX_WEAPON_LV) return false
        if (relics.length >= MAX_RELIC_SLOTS && lv === 0) return false
        return true
      })
    }

    function rollShopInventory(isManualRefresh) {
      var availWeapons = getAvailableRelicsForShop()
      var usedIds = {}
      var lowHp = player && (player.hp / Math.max(1, player.maxHp)) < 0.65
      var nextItems = [null, null, null, null]

      // 保留已锁定且未售出的商品
      for (var i = 0; i < 4; i++) {
        var mem = isManualRefresh ? shopItems[i] : shopLockedMemory[i]
        if (mem && mem.locked && !mem.sold) {
          // 武装若已满级则不保留
          if (mem.kind === 'weapon' && relicLv(mem.id) >= MAX_WEAPON_LV) continue
          var copy = Object.assign({}, mem, { locked: true, sold: false })
          if (copy.kind === 'weapon') {
            var rel = findRelic(copy.id)
            if (rel) copy = Object.assign(makeWeaponShopCard(rel), { locked: true })
          }
          nextItems[i] = copy
          usedIds[copy.id] = true
        }
      }

      for (var slot = 0; slot < 4; slot++) {
        if (nextItems[slot]) continue
        var item = null
        // 槽位 0 优先武装/武装升级，槽位 1 优先乐队器材（含常驻拾取范围词条），槽位 2 混池，槽位 3 低血提高应急补给权重
        if ((slot === 0 || (slot === 2 && Math.random() < 0.52)) && availWeapons.length > 0) {
          var wCand = availWeapons.filter(function (w) { return !usedIds[w.id] })
          if (wCand.length > 0) {
            var pickW = wCand[Math.floor(Math.random() * wCand.length)]
            item = makeWeaponShopCard(pickW)
          }
        }
        if (!item && slot === 1 && !usedIds.gear_pickup && Math.random() < 0.55) {
          // 常驻拾取范围词条高概率出现
          item = makeGearShopCard(GEAR_CARDS[0], 'white')
        }
        if (!item && (slot === 3 || Math.random() < (lowHp ? 0.58 : 0.28))) {
          var sCand = SUPPLY_CARDS.filter(function (s) { return !usedIds[s.id] })
          if (sCand.length > 0) {
            var pickS = lowHp && !usedIds.sup_heal && Math.random() < 0.55
              ? SUPPLY_CARDS[0]
              : sCand[Math.floor(Math.random() * sCand.length)]
            item = makeSupplyShopCard(pickS)
          }
        }
        if (!item) {
          var gCand = GEAR_CARDS.filter(function (g) { return !usedIds[g.id] })
          var pickG = gCand.length ? gCand[Math.floor(Math.random() * gCand.length)] : GEAR_CARDS[0]
          var rolledTier = rollShopTier()
          item = makeGearShopCard(pickG, pickG.tier === 'gold' ? 'gold' : rolledTier)
        }
        usedIds[item.id] = true
        nextItems[slot] = item
      }
      shopItems = nextItems
      syncShopLockedMemory()
    }

    function syncShopLockedMemory() {
      for (var i = 0; i < 4; i++) {
        shopLockedMemory[i] = (shopItems[i] && shopItems[i].locked && !shopItems[i].sold) ? Object.assign({}, shopItems[i]) : null
      }
    }

    function getRefreshCost() {
      return shopPricesRefresh[Math.min(shopRefreshCount, shopPricesRefresh.length - 1)]
    }

    function renderShopUI() {
      if (!player) return
      elShopTitle.textContent = '星音器材店 · STAGE ' + pad2(stageNum) + ' 幕间'
      elShopHp.textContent = '❤ ' + Math.ceil(player.hp) + '/' + player.maxHp + (player.shield > 0 ? (' +' + Math.ceil(player.shield) + '盾') : '')
      elShopGold.textContent = '◈ ' + gold
      var rCost = getRefreshCost()
      elShopRefreshBtn.textContent = '↻ 刷新 ' + rCost + '◈'
      elShopRefreshBtn.disabled = gold < rCost

      elShopGrid.innerHTML = ''
      shopItems.forEach(function (item, idx) {
        var card = document.createElement('div')
        card.className = 'aq-shop-card tier-' + item.tier + (item.sold ? ' is-sold' : '') + (item.locked ? ' is-locked' : '')
        card.innerHTML =
          '<div class="aq-shop-card-top">' +
            '<span class="aq-shop-cat">' + TIER_LABEL[item.tier] + ' · ' + item.catLabel + '</span>' +
            '<button class="aq-lock-btn' + (item.locked ? ' is-active' : '') + '" type="button" data-lock="' + idx + '">' + (item.locked ? '🔒 已锁' : '🔓 锁定') + '</button>' +
          '</div>' +
          '<div class="aq-shop-card-ico">' + getPixelIcon(item.icon) + '</div>' +
          '<h3 class="aq-shop-card-name">' + item.name + '</h3>' +
          '<p class="aq-shop-card-desc">' + item.desc + '</p>' +
          '<button class="aq-shop-buy-btn" type="button" data-buy="' + idx + '"' + (item.sold || gold < item.price ? ' disabled' : '') + '>' +
            (item.sold ? '已售罄' : ('◈ ' + item.price + ' 购买')) +
          '</button>'
        elShopGrid.appendChild(card)
      })

      elShopGrid.querySelectorAll('[data-lock]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = parseInt(btn.getAttribute('data-lock'), 10)
          if (!shopItems[i] || shopItems[i].sold) return
          shopItems[i].locked = !shopItems[i].locked
          syncShopLockedMemory()
          saveRunState(true, stageNum)
          renderShopUI()
        })
      })

      elShopGrid.querySelectorAll('[data-buy]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = parseInt(btn.getAttribute('data-buy'), 10)
          buyShopItem(i)
        })
      })

      // 底部已装备武装与核心面板
      var st = getStats()
      var ownedHtml = ''
      relics.forEach(function (entry) {
        var r = findRelic(entry.id)
        if (!r) return
        ownedHtml += '<span class="aq-shop-owned-pill"><span class="aq-mini-ico">' + getPixelIcon(r.id) + '</span>' + r.name + ' Lv.' + entry.lv + '</span>'
      })
      ownedHtml += '<span class="aq-shop-owned-stat">伤×' + st.dmgMul.toFixed(2) + '</span>'
      ownedHtml += '<span class="aq-shop-owned-stat">速×' + st.atkSpdMul.toFixed(2) + '</span>'
      ownedHtml += '<span class="aq-shop-owned-stat">暴' + Math.round(st.critRate * 100) + '%</span>'
      ownedHtml += '<span class="aq-shop-owned-stat">拾取' + Math.round(st.pickupRange) + '</span>'
      elShopOwned.innerHTML = ownedHtml
    }

    function buyShopItem(idx) {
      var item = shopItems[idx]
      if (!item || item.sold || gold < item.price) return
      gold -= item.price
      item.sold = true
      item.locked = false
      audio.buy()

      if (item.kind === 'weapon') {
        var existing = relics.find(function (x) { return x.id === item.id })
        if (existing) existing.lv = Math.min(MAX_WEAPON_LV, (existing.lv || 1) + 1)
        else if (relics.length < MAX_RELIC_SLOTS) relics.push({ id: item.id, lv: 1 })
        renderRelicGrid()
      } else if (item.kind === 'gear') {
        if (item.stat === 'pickupRange') gearBonuses.pickupRange += Math.round(item.val)
        else if (item.stat === 'dmgBonus') gearBonuses.dmgBonus += item.val
        else if (item.stat === 'atkSpdBonus') gearBonuses.atkSpdBonus += item.val
        else if (item.stat === 'moveBonus') gearBonuses.moveBonus += item.val
        else if (item.stat === 'critBonus') { gearBonuses.critBonus += item.val; gearBonuses.critDmgBonus += 0.18 }
        else if (item.stat === 'chargeBonus') gearBonuses.chargeBonus += item.val
        else if (item.stat === 'lifestealBonus') gearBonuses.lifestealBonus = (gearBonuses.lifestealBonus || 0) + 1
        else if (item.stat === 'killHealBonus') gearBonuses.killHealBonus = (gearBonuses.killHealBonus || 0) + 1
        else if (item.stat === 'regenBonus') gearBonuses.regenBonus = (gearBonuses.regenBonus || 0) + 1
        else if (item.stat === 'maxHpBonus') { player.maxHp += Math.round(item.val); player.hp = Math.min(player.maxHp, player.hp + Math.round(item.val)) }
        else if (item.stat === 'allBonus') {
          gearBonuses.dmgBonus += 0.16; gearBonuses.atkSpdBonus += 0.12; gearBonuses.critBonus += 0.08; gearBonuses.pickupRange += 30
        }
      } else if (item.kind === 'supply') {
        if (item.supplyKind === 'heal') player.hp = Math.min(player.maxHp, player.hp + item.val)
        else if (item.supplyKind === 'fullheal') { player.maxHp += 10; player.hp = player.maxHp }
        else if (item.supplyKind === 'tempShield') { player.shield += item.val; gearBonuses.nextTempShield += item.val }
        else if (item.supplyKind === 'fillUlt') { player.energy = 100 }
      }

      syncShopLockedMemory()
      renderVitals()
      saveRunState(true, stageNum)
      renderShopUI()
    }

    function openShopModal() {
      if (stagePhase !== 'intermission') return
      state = 'shop'
      renderShopUI()
      elShopOverlay.hidden = false
    }

    function closeShopModalKeepEntity() {
      elShopOverlay.hidden = true
      if (state === 'shop') state = 'playing'
      if (shopEntity) shopEntity.insideLock = true
      if (elNextStageBar) elNextStageBar.hidden = false
    }

    function advanceFromShopToNextStage() {
      elShopOverlay.hidden = true
      if (elNextStageBar) elNextStageBar.hidden = true
      if (shopEntity) {
        spawnParticles(shopEntity.x, shopEntity.y, '#ffe89c', 28, 1.5)
        spawnSparks(shopEntity.x, shopEntity.y, '#ff9ec2', 18)
        shopEntity = null
      }
      state = 'playing'
      loadStage(stageNum + 1)
    }

    /* =====================================================================
       局内升级三选一（无底部确认键：单击选中高亮，再点同卡即确认领取）
       ===================================================================== */
    function openDraft() {
      state = 'draft'; audio.boon(); draftChoices = []; pendingChoiceIdx = -1

      var availWeapons = getAvailableRelicsForShop()
      var weaponSlots = availWeapons.length > 0 ? (relics.length < 3 ? 2 : (Math.random() < 0.55 ? 2 : 1)) : 0
      var wPool = availWeapons.slice()
      for (var wi = 0; wi < weaponSlots && wPool.length > 0; wi++) {
        var rIdx = Math.floor(Math.random() * wPool.length)
        draftChoices.push({ kind: 'relic', data: wPool.splice(rIdx, 1)[0] })
      }

      var bPool = BOONS.slice()
      var draftGuard = 0
      while (draftChoices.length < 3 && bPool.length > 0 && draftGuard++ < 50) {
        var totalW = 0
        for (var j = 0; j < bPool.length; j++) totalW += bPool[j].rarity === 'common' ? 50 : bPool[j].rarity === 'rare' ? 32 : 18
        var roll = Math.random() * totalW, pi = 0
        for (var k = 0; k < bPool.length; k++) {
          roll -= bPool[k].rarity === 'common' ? 50 : bPool[k].rarity === 'rare' ? 32 : 18
          if (roll <= 0) { pi = k; break }
        }
        draftChoices.push({ kind: 'boon', data: bPool.splice(pi, 1)[0] })
      }

      if (elBoonBadge) elBoonBadge.textContent = 'LV ' + player.level + ' 星屑升级'
      elBoonTitle.textContent = '汲取一缕星音回响'
      elBoonGrid.innerHTML = ''

      draftChoices.forEach(function (entry, idx) {
        var card = document.createElement('button')
        card.type = 'button'
        if (entry.kind === 'relic') {
          var r = entry.data
          var lv = relicLv(r.id)
          var nextLv = lv + 1
          card.className = 'aq-boon-card is-gear rarity-' + r.rarity
          card.innerHTML =
            '<div class="aq-boon-top"><span class="aq-boon-rarity">' + r.category + '武装</span><span class="aq-boon-key">按 ' + (idx + 1) + '</span></div>' +
            '<div class="aq-boon-ico-box">' + getPixelIcon(r.id) + '</div>' +
            '<h3 class="aq-boon-name">' + r.name + '</h3>' +
            '<p class="aq-boon-desc">' + r.lvDesc[Math.min(nextLv - 1, r.lvDesc.length - 1)] + '</p>' +
            '<span class="aq-boon-stack">' + (lv > 0 ? ('升级：Lv.' + lv + ' → Lv.' + nextLv + (nextLv === MAX_WEAPON_LV ? ' ★质变' : '')) : ('新武装（' + relics.length + '/' + MAX_RELIC_SLOTS + '）')) + '</span>' +
            '<span class="aq-boon-confirm-tip">✦ 再次点击确认领取</span>'
        } else {
          var b = entry.data, cur = boonStack(b.id)
          card.className = 'aq-boon-card rarity-' + b.rarity
          card.innerHTML =
            '<div class="aq-boon-top"><span class="aq-boon-rarity">星音祝福 · ' + RARITY_LABEL[b.rarity] + '</span><span class="aq-boon-key">按 ' + (idx + 1) + '</span></div>' +
            '<div class="aq-boon-ico-box">' + getPixelIcon(b.id) + '</div>' +
            '<h3 class="aq-boon-name">' + b.name + '</h3>' +
            '<p class="aq-boon-desc">' + b.desc + '</p>' +
            '<span class="aq-boon-stack">' + (cur > 0 ? ('已叠加 ' + cur + ' 层 → ' + (cur + 1) + ' 层') : '新祝福') + '</span>' +
            '<span class="aq-boon-confirm-tip">✦ 再次点击确认领取</span>'
        }
        card.addEventListener('click', function () { handleDraftCardTap(idx) })
        elBoonGrid.appendChild(card)
      })
      elBoonOverlay.hidden = false
    }

    function handleDraftCardTap(idx) {
      if (state !== 'draft' || !draftChoices[idx]) return
      if (pendingChoiceIdx === idx) {
        confirmDraftChoice()
        return
      }
      pendingChoiceIdx = idx
      var cards = elBoonGrid.querySelectorAll('.aq-boon-card')
      for (var i = 0; i < cards.length; i++) cards[i].classList.toggle('is-picked', i === idx)
    }

    function confirmDraftChoice() {
      if (state !== 'draft' || pendingChoiceIdx < 0 || !draftChoices[pendingChoiceIdx]) return
      var entry = draftChoices[pendingChoiceIdx]
      if (entry.kind === 'relic') {
        var r = entry.data
        var existing = relics.find(function (x) { return x.id === r.id })
        if (existing) existing.lv = Math.min(MAX_WEAPON_LV, (existing.lv || 1) + 1)
        else if (relics.length < MAX_RELIC_SLOTS) relics.push({ id: r.id, lv: 1 })
        renderRelicGrid()
      } else {
        var b = entry.data
        boons[b.id] = (boons[b.id] || 0) + 1
        if (b.id === 'vitality') { player.maxHp += 18; player.hp = Math.min(player.maxHp, player.hp + 20) }
        else if (b.id === 'aegis') player.shield = Math.min(140, player.shield + 22)
      }
      renderVitals()
      pendingChoiceIdx = -1
      if (pendingLevelUps > 0) {
        pendingLevelUps--
        openDraft()
        return
      }
      elBoonOverlay.hidden = true
      state = 'playing'
      saveRunState(stagePhase === 'intermission', stageNum)
    }

    /* =====================================================================
       三位角色自动锁敌、实体大武器攻击与大招（攻速下调 30%，保留射程差）
       ===================================================================== */
    function findAutoTarget(range) {
      var best = null, bestD = range
      for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i]
        var d = hypot(e.x - player.x, e.y - player.y)
        if (d < bestD) { bestD = d; best = e }
      }
      return best
    }

    function findDensestTarget(range) {
      var best = null, bestScore = -1
      for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i]
        var d = hypot(e.x - player.x, e.y - player.y)
        if (d > range) continue
        var cluster = 1
        for (var j = 0; j < enemies.length; j++) {
          if (i !== j && hypot(enemies[j].x - e.x, enemies[j].y - e.y) < 110) cluster++
        }
        var scoreW = cluster * 10 - d * 0.015
        if (scoreW > bestScore) { bestScore = scoreW; best = e }
      }
      return best || findAutoTarget(range)
    }

    function findNearEnemyBullet(range) {
      var best = null, bestD = range
      for (var i = 0; i < projectiles.length; i++) {
        var p = projectiles[i]
        if (p.fromPlayer) continue
        var d = hypot(p.x - player.x, p.y - player.y)
        if (d < bestD) { bestD = d; best = p }
      }
      return best
    }

    function spawnSakikoPianoStrike(tx, ty, rad, dmg, sourceKey) {
      var x = clamp(tx, PLAY_MIN_X + 24, PLAY_MAX_X - 24)
      var y = clamp(ty, PLAY_MIN_Y + 24, PLAY_MAX_Y - 24)
      pianoZones.push({
        x: x, y: y, r: rad, dmg: dmg,
        timer: 0.25, maxTimer: 0.25,
        sourceKey: sourceKey || 'basic'
      })
    }

    function detonateSakikoZone(z) {
      soundPillars.push({ x: z.x, y: z.y, r: z.r, life: 0.28, maxLife: 0.28 })
      blasts.push({ x: z.x, y: z.y, r: z.r * 1.05, color: '#8ec5ff', life: 0.28, maxLife: 0.28, rune: true })
      addDecal(z.x, z.y, z.r * 0.72, '#8ec5ff', 1.6, true)
      shake = Math.max(shake, z.sourceKey === 'ult' ? 6 : 3.2)
      spawnSparks(z.x, z.y, '#d6eeff', 10)
      audio.chord()
      for (var i = enemies.length - 1; i >= 0; i--) {
        var e = enemies[i]
        if (!e) continue
        if (hypot(e.x - z.x, e.y - z.y) <= z.r + e.r) {
          e.slowTimer = Math.max(e.slowTimer, 1.35)
          var a = Math.atan2(e.y - z.y, e.x - z.x)
          damageEnemy(e, i, z.dmg, Math.cos(a) * 140, Math.sin(a) * 140, z.sourceKey === 'ult', z.sourceKey)
        }
      }
      for (var sp = projectiles.length - 1; sp >= 0; sp--) {
        var spr = projectiles[sp]
        if (!spr.fromPlayer && hypot(spr.x - z.x, spr.y - z.y) <= z.r + spr.r) {
          spawnSparks(spr.x, spr.y, '#8ec5ff', 5)
          projectiles.splice(sp, 1)
        }
      }
    }

    function fireAutoAttack(target) {
      if (state !== 'playing' || !player || player.atkCd > 0 || !target) return
      var st = getStats()
      player.aim = Math.atan2(target.y - player.y, target.x - player.x)
      if (Math.abs(target.x - player.x) > 4) player.facing = target.x >= player.x ? 1 : -1

      if (player.charId === 'anon') {
        /* 千早爱音：星光大剑三段重斩循环 */
        var combo = player.combo % 3
        player.combo = combo + 1; player.comboReset = 1.2
        // 攻速降低 30% 基准
        player.atkCd = (combo === 2 ? 0.58 : 0.42) / st.atkSpdMul
        player.atkAnim = 0.24
        audio.slash(combo)

        // 半径扩大至原版 1.6 倍 (82*1.6 ≈ 132)
        var reach = (combo === 2 ? 148 : 132) * st.reachMul
        var arcHalf = combo === 2 ? 1.42 : 1.32 // ~150° 扇形
        var dir = combo === 1 ? -1 : 1
        player.weaponDur = 0.22
        player.weaponTimer = 0.22
        player.weaponSpinDir = dir
        player.weaponFrom = player.aim - arcHalf * dir
        player.weaponTo = player.aim + arcHalf * dir

        var dmg = combo === 2 ? 36 : (combo === 1 ? 28 : 26)
        slashes.push({
          x: player.x, y: player.y, ang: player.aim, reach: reach, arcHalf: arcHalf,
          combo: combo, dir: dir, color: combo === 2 ? '#ffe0f0' : '#ff4fa3',
          life: 0.22, maxLife: 0.22
        })

        // 第 3 斩：重劈并向前劈出宽幅穿透月牙剑气（约半屏距离 460px）
        if (combo === 2) {
          projectiles.push({
            fromPlayer: true, kind: 'crescent', sourceKey: 'basic',
            x: player.x + Math.cos(player.aim) * 32, y: player.y + Math.sin(player.aim) * 32,
            vx: Math.cos(player.aim) * 560, vy: Math.sin(player.aim) * 560,
            r: 34 * st.reachMul, dmg: 30, life: 0.82, pierce: 8 + boonStack('reach') * 2,
            color: '#ff4fa3', trail: []
          })
        }

        // 近身扇形挥斩命中 + 击退
        for (var i = enemies.length - 1; i >= 0; i--) {
          var e = enemies[i]
          if (!e) continue
          var dx = e.x - player.x, dy = e.y - player.y, dist = hypot(dx, dy)
          if (dist <= reach + e.r && (Math.abs(angleDiff(player.aim, Math.atan2(dy, dx))) <= arcHalf || dist < 38)) {
            var push = combo === 0 ? 270 : 210
            damageEnemy(e, i, dmg, Math.cos(Math.atan2(dy, dx)) * push, Math.sin(Math.atan2(dy, dx)) * push, false, 'basic')
          }
        }
        // 劈碎敌方弹幕：触发清脆音效 + 获得额外大招充能 (+6%)
        for (var j = projectiles.length - 1; j >= 0; j--) {
          var pr = projectiles[j]
          if (pr.fromPlayer) continue
          var pd = hypot(pr.x - player.x, pr.y - player.y)
          if (pd <= reach + pr.r + 16 && Math.abs(angleDiff(player.aim, Math.atan2(pr.y - player.y, pr.x - player.x))) <= arcHalf + 0.35) {
            audio.deflect()
            gainEnergy(6 * st.chargeMul)
            spawnSparks(pr.x, pr.y, '#ffe596', 8, player.aim)
            addScore(40, pr.x, pr.y, '劈弹 +6%能')
            projectiles.splice(j, 1)
          }
        }
      } else if (player.charId === 'mutsumi') {
        /* 若叶睦：翡翠长弓拉弦连射 + 第 4 击和弦齐射 */
        var mCombo = player.combo % 4
        player.combo = mCombo + 1; player.comboReset = 1.4
        // 攻速降低 30% 基准
        player.atkCd = (mCombo === 3 ? 0.52 : 0.36) / st.atkSpdMul
        player.atkAnim = 0.22
        player.bowRecoil = 0.20
        player.bowDraw = 0
        if (mCombo === 3) player.bowAura = 0.38
        audio.shoot(mCombo)

        var pierce = 2 + boonStack('reach')
        if (mCombo === 3) {
          // 第 4 击和弦齐射：扇形 3~5 支穿透翡翠光矢
          var count = Math.min(5, 3 + Math.floor(boonStack('reach') * 0.8 + Math.floor((player.level - 1) / 5)))
          var spread = 0.14
          for (var s = 0; s < count; s++) {
            var offset = (s - (count - 1) * 0.5) * spread
            var ang = player.aim + offset
            projectiles.push({
              fromPlayer: true, kind: 'arrow', sourceKey: 'basic',
              x: player.x + Math.cos(ang) * 24, y: player.y + Math.sin(ang) * 24,
              vx: Math.cos(ang) * 690, vy: Math.sin(ang) * 690,
              r: 10, dmg: 24, life: 0.98, pierce: pierce + 1,
              color: '#3bff96', trail: []
            })
          }
        } else {
          var a0 = player.aim
          projectiles.push({
            fromPlayer: true, kind: 'arrow', sourceKey: 'basic',
            x: player.x + Math.cos(a0) * 24, y: player.y + Math.sin(a0) * 24,
            vx: Math.cos(a0) * 700, vy: Math.sin(a0) * 700,
            r: 9, dmg: 27, life: 0.95, pierce: pierce,
            color: '#3bff96', trail: []
          })
        }
      } else {
        /* 丰川祥子：月光权杖挥杖引雷 + 第 3 击三连和弦 */
        var sCombo = player.combo % 3
        player.combo = sCombo + 1; player.comboReset = 1.5
        // 攻速降低 30% 基准
        player.atkCd = (sCombo === 2 ? 0.78 : 0.60) / st.atkSpdMul
        player.atkAnim = 0.28
        player.staffLift = 0.28

        var rad = (sCombo === 2 ? 84 : 90) * st.reachMul
        if (sCombo === 2) {
          // 第 3 击三连和弦：按节拍依次引爆 3 个部分重叠的琴键法阵
          var baseTx = target.x, baseTy = target.y
          for (var k = 0; k < 3; k++) {
            (function (idx) {
              var angK = (Math.PI * 2 * idx) / 3 + player.aim
              var offR = idx === 0 ? 0 : 54
              var zx = baseTx + Math.cos(angK) * offR
              var zy = baseTy + Math.sin(angK) * offR
              if (idx === 0) {
                spawnSakikoPianoStrike(zx, zy, rad, 32, 'basic')
              } else {
                delayedActions.push({
                  timer: idx * 0.14,
                  fn: function () {
                    if (state === 'playing' && stagePhase === 'combat') {
                      player.staffLift = 0.18
                      spawnSakikoPianoStrike(zx, zy, rad, 32, 'basic')
                    }
                  }
                })
              }
            })(k)
          }
        } else {
          spawnSakikoPianoStrike(target.x, target.y, rad, 36, 'basic')
        }
      }
    }

    function triggerDash() {
      if (state !== 'playing' || !player || player.dashCd > 0 || player.dashTime > 0) return
      audio.unlock()
      var st = getStats(), dx = 0, dy = 0
      if (keys.KeyW || keys.ArrowUp) dy -= 1
      if (keys.KeyS || keys.ArrowDown) dy += 1
      if (keys.KeyA || keys.ArrowLeft) dx -= 1
      if (keys.KeyD || keys.ArrowRight) dx += 1
      if (Math.abs(joyVec.x) > 0.08 || Math.abs(joyVec.y) > 0.08) { dx = joyVec.x; dy = joyVec.y }
      var len = hypot(dx, dy)
      if (len < 0.05) { dx = Math.cos(player.aim); dy = Math.sin(player.aim) }
      else { dx /= len; dy /= len }

      player.dashDx = dx; player.dashDy = dy; player.dashTime = 0.18
      player.dashMaxCd = 0.72 * st.dashCdMul
      player.dashCd = player.dashMaxCd
      player.invuln = Math.max(player.invuln, 0.30)
      audio.dash()
      spawnSparks(player.x, player.y, CHARS[player.charId].accent, 8, Math.atan2(-dy, -dx))
      updateSkillOrbs()
    }

    function triggerUlt() {
      if (state !== 'playing' || !player || player.energy < 100) return
      audio.unlock()
      player.energy = 0; ultWasReady = false
      player.invuln = Math.max(player.invuln, 1.0)
      renderVitals(); audio.ult(); shake = 14
      floatTexts.push({ x: player.x, y: player.y - 42, text: '★ ' + CHARS[player.charId].ultName + '！', color: '#ffe89c', life: 1.4, maxLife: 1.4 })
      addDecal(player.x, player.y, 130, CHARS[player.charId].accent, 2.4, true)

      if (player.charId === 'anon') {
        /* 爱音大招：大剑膨胀至 2.5 倍，高速 360° 旋风斩 + 三道巨型月牙波，期间免疫碰撞伤害 */
        player.ultSpinTimer = 1.45
        for (var w = 0; w < 3; w++) {
          (function (idx) {
            delayedActions.push({
              timer: idx * 0.32,
              fn: function () {
                if (!player || stagePhase !== 'combat') return
                var a = player.aim + (idx - 1) * 0.28
                projectiles.push({
                  fromPlayer: true, kind: 'crescent', sourceKey: 'ult',
                  x: player.x + Math.cos(a) * 40, y: player.y + Math.sin(a) * 40,
                  vx: Math.cos(a) * 640, vy: Math.sin(a) * 640,
                  r: 72, dmg: 76, life: 1.15, pierce: 25, color: '#ff4fa3', trail: []
                })
                audio.slash(2)
              }
            })
          })(w)
        }
      } else if (player.charId === 'mutsumi') {
        /* 若叶睦大招：双倍巨型光弓，向敌群密集处射出翡翠箭雨 + 超宽贯通光矢，4 秒移速攻速大增 */
        player.mutsumiUltBowTimer = 1.25
        player.mutsumiUltBuff = 4.0
        var clusterT = findDensestTarget(720) || { x: player.x + Math.cos(player.aim) * 260, y: player.y + Math.sin(player.aim) * 260 }
        var baseA = Math.atan2(clusterT.y - player.y, clusterT.x - player.x)
        player.aim = baseA
        // 超宽翡翠贯通激光箭
        projectiles.push({
          fromPlayer: true, kind: 'emeraldBeam', sourceKey: 'ult',
          x: player.x + Math.cos(baseA) * 32, y: player.y + Math.sin(baseA) * 32,
          vx: Math.cos(baseA) * 860, vy: Math.sin(baseA) * 860,
          r: 44, dmg: 92, life: 1.1, pierce: 40, forceCrit: true, color: '#3bff96', trail: []
        })
        // 持续翡翠箭雨覆盖敌群密集区
        for (var v = 0; v < 5; v++) {
          (function (wave) {
            delayedActions.push({
              timer: wave * 0.16,
              fn: function () {
                if (!player || stagePhase !== 'combat') return
                var tgt = findDensestTarget(720) || clusterT
                var angW = Math.atan2(tgt.y - player.y, tgt.x - player.x)
                for (var s = -2; s <= 2; s++) {
                  var a = angW + s * 0.11
                  projectiles.push({
                    fromPlayer: true, kind: 'arrow', sourceKey: 'ult',
                    x: player.x + Math.cos(a) * 26, y: player.y + Math.sin(a) * 26,
                    vx: Math.cos(a) * 760, vy: Math.sin(a) * 760,
                    r: 12, dmg: 44, life: 1.05, pierce: 6, forceCrit: true, color: '#3bff96', trail: []
                  })
                }
                audio.shoot(wave)
              }
            })
          })(v)
        }
      } else {
        /* 丰川祥子大招：权杖高举旋转，琴键环扩散，按节拍全屏密集降下多道月光音柱，立即刷新满层月盾 */
        player.sakikoUltTimer = 1.5
        var fullShield = Math.max(40, CHARS.sakiko.shield + boonStack('aegis') * 22 + 22)
        player.shield = Math.max(player.shield, fullShield)
        renderVitals()
        for (var p = 0; p < 10; p++) {
          (function (beat) {
            delayedActions.push({
              timer: beat * 0.12,
              fn: function () {
                if (!player || stagePhase !== 'combat') return
                var tx, ty
                if (enemies.length > 0) {
                  var ePick = enemies[Math.floor(Math.random() * enemies.length)]
                  tx = ePick.x + (Math.random() - 0.5) * 40
                  ty = ePick.y + (Math.random() - 0.5) * 40
                } else {
                  tx = player.x + (Math.random() - 0.5) * 480
                  ty = player.y + (Math.random() - 0.5) * 320
                }
                spawnSakikoPianoStrike(tx, ty, 108, 72, 'ult')
              }
            })
          })(p)
        }
      }
    }

    /* =====================================================================
       全武装化遗器系统运行逻辑（v2 大幅强化：伤害 +50%，体积每级 +24%，重点强化黑胶唱片击退）
       ===================================================================== */
    function updateAutonomousWeapons(dt) {
      if (stagePhase !== 'combat') return
      var st = getStats()

      /* 1. 星形吉他拨片（环绕近防型） */
      var pickLv = relicLv('pick_star')
      if (pickLv > 0) {
        var pScale = weaponSizeScale(pickLv)
        var pCount = pickLv >= 5 ? 6 : (1 + pickLv)
        var pRad = 56 + pickLv * 9
        var pSpd = 3.6 + pickLv * 0.48
        var pSize = 11 * pScale
        var pDmg = 22 + pickLv * 9
        for (var i = 0; i < pCount; i++) {
          var ang = elapsed * pSpd + (Math.PI * 2 * i) / pCount
          var ox = player.x + Math.cos(ang) * pRad, oy = player.y + Math.sin(ang) * pRad
          for (var op = projectiles.length - 1; op >= 0; op--) {
            if (!projectiles[op].fromPlayer && hypot(projectiles[op].x - ox, projectiles[op].y - oy) < pSize + 10) {
              spawnSparks(ox, oy, '#ffe596', 4); projectiles.splice(op, 1)
            }
          }
          for (var oe = enemies.length - 1; oe >= 0; oe--) {
            var en = enemies[oe]
            if (!en) continue
            if ((!en.pickHitCd || elapsed > en.pickHitCd) && hypot(en.x - ox, en.y - oy) < en.r + pSize) {
              en.pickHitCd = elapsed + (pickLv >= 5 ? 0.20 : 0.30)
              damageEnemy(en, oe, pDmg, Math.cos(ang) * 180, Math.sin(ang) * 180, false, 'relic_pick_star')
              if (pickLv >= 5) {
                var sa = Math.atan2(en.y - player.y, en.x - player.x)
                projectiles.push({ fromPlayer: true, kind: 'star', sourceKey: 'relic_pick_star', x: ox, y: oy, vx: Math.cos(sa) * 540, vy: Math.sin(sa) * 540, r: 9.5, dmg: 36, life: 0.65, pierce: 2, color: '#ffe596', trail: [] })
              }
            }
          }
        }
      }

      /* 2. 春日影黑胶唱片（重点强化：强力击退 + 更大半径/体积 + 高频近防核心） */
      var vinLv = relicLv('haruhikage_score')
      if (vinLv > 0) {
        var vScale = weaponSizeScale(vinLv)
        var vCount = vinLv >= 5 ? 4 : (vinLv >= 4 ? 3 : vinLv >= 2 ? 2 : 1)
        var vRad = 104 + vinLv * 11
        var vSpd = -(2.45 + vinLv * 0.34)
        var vSize = 18 * vScale
        var vDmg = 34 + vinLv * 14
        for (var vi = 0; vi < vCount; vi++) {
          var vang = elapsed * vSpd + (Math.PI * 2 * vi) / vCount
          var vx = player.x + Math.cos(vang) * vRad, vy = player.y + Math.sin(vang) * vRad
          for (var ve = enemies.length - 1; ve >= 0; ve--) {
            var env = enemies[ve]
            if (!env) continue
            if ((!env.vinHitCd || elapsed > env.vinHitCd) && hypot(env.x - vx, env.y - vy) < env.r + vSize) {
              env.vinHitCd = elapsed + 0.22
              var ka = Math.atan2(env.y - player.y, env.x - player.x)
              // 强力弹开贴脸怪潮
              var pushForce = 460 + vinLv * 45
              damageEnemy(env, ve, vDmg, Math.cos(ka) * pushForce, Math.sin(ka) * pushForce, false, 'relic_haruhikage_score')
            }
          }
        }
        if (vinLv >= 5) {
          weaponTimers.vinylWave -= dt
          if (weaponTimers.vinylWave <= 0) {
            weaponTimers.vinylWave = 2.2 / st.atkSpdMul
            blasts.push({ x: player.x, y: player.y, r: 190, color: '#ffcb6b', life: 0.34, maxLife: 0.34, rune: true })
            for (var vw = enemies.length - 1; vw >= 0; vw--) {
              var enW = enemies[vw]
              if (!enW) continue
              if (hypot(enW.x - player.x, enW.y - player.y) < 190 + enW.r) {
                var wa = Math.atan2(enW.y - player.y, enW.x - player.x)
                damageEnemy(enW, vw, 74, Math.cos(wa) * 520, Math.sin(wa) * 520, false, 'relic_haruhikage_score')
              }
            }
          }
        }
      }

      /* 3. 混响音浪力场（地面领域型） */
      var revLv = relicLv('reverb_pedal')
      if (revLv > 0) {
        weaponTimers.reverb -= dt
        var revCd = Math.max(0.24, (0.58 - (revLv - 1) * 0.08) / st.atkSpdMul)
        if (weaponTimers.reverb <= 0) {
          weaponTimers.reverb = revCd
          var revRad = (96 * weaponSizeScale(revLv)) * st.reachMul
          var revDmg = 18 + revLv * 8
          blasts.push({ x: player.x, y: player.y, r: revRad, color: revLv >= 5 ? '#e0a0ff' : '#b17aff', life: 0.24, maxLife: 0.24 })
          for (var re = enemies.length - 1; re >= 0; re--) {
            var enR = enemies[re]
            if (!enR) continue
            if (hypot(enR.x - player.x, enR.y - player.y) <= revRad + enR.r) {
              enR.slowTimer = Math.max(enR.slowTimer, revLv >= 5 ? 1.8 : 1.1)
              damageEnemy(enR, re, revDmg, 0, 0, false, 'relic_reverb_pedal')
            }
          }
        }
      }

      /* 4. LIVE 聚光灯阵（地面领域型） */
      var spotLv = relicLv('spotlight_rig')
      if (spotLv > 0 && enemies.length > 0) {
        weaponTimers.spotlight -= dt
        if (weaponTimers.spotlight <= 0) {
          weaponTimers.spotlight = Math.max(1.5, (3.2 - (spotLv - 1) * 0.38) / st.atkSpdMul)
          var sCnt = spotLv >= 5 ? 3 : (spotLv >= 3 ? 2 : 1)
          var sRad = (74 * weaponSizeScale(spotLv)) * st.reachMul
          for (var sc = 0; sc < sCnt; sc++) {
            var tEn = enemies[Math.floor(Math.random() * enemies.length)]
            if (!tEn) break
            spotlights.push({
              x: clamp(tEn.x, PLAY_MIN_X + 40, PLAY_MAX_X - 40),
              y: clamp(tEn.y, PLAY_MIN_Y + 40, PLAY_MAX_Y - 40),
              r: sRad, dmg: 22 + spotLv * 9, tick: 0,
              life: spotLv >= 5 ? 3.8 : 3.0, maxLife: spotLv >= 5 ? 3.8 : 3.0,
              evolved: spotLv >= 5
            })
          }
        }
      }
      for (var sli = spotlights.length - 1; sli >= 0; sli--) {
        var sl = spotlights[sli]
        sl.life -= dt; sl.tick -= dt
        if (sl.tick <= 0) {
          sl.tick = 0.34
          for (var se2 = enemies.length - 1; se2 >= 0; se2--) {
            var enS2 = enemies[se2]
            if (!enS2) continue
            if (hypot(enS2.x - sl.x, enS2.y - sl.y) <= sl.r + enS2.r) {
              enS2.slowTimer = Math.max(enS2.slowTimer, 1.0)
              damageEnemy(enS2, se2, sl.dmg, 0, 0, false, 'relic_spotlight_rig')
            }
          }
        }
        if (sl.life <= 0) {
          if (sl.evolved) {
            blasts.push({ x: sl.x, y: sl.y, r: sl.r * 1.25, color: '#ffe08a', life: 0.32, maxLife: 0.32, rune: true })
            for (var se3 = enemies.length - 1; se3 >= 0; se3--) {
              var enS3 = enemies[se3]
              if (!enS3) continue
              if (hypot(enS3.x - sl.x, enS3.y - sl.y) <= sl.r * 1.25 + enS3.r) {
                damageEnemy(enS3, se3, 108, 0, 0, true, 'relic_spotlight_rig')
              }
            }
          }
          spotlights.splice(sli, 1)
        }
      }

      /* 5. 过载电弧单块（连锁弹射型） */
      var arcLv = relicLv('arc_pedal')
      if (arcLv > 0 && enemies.length > 0) {
        weaponTimers.arc -= dt
        if (weaponTimers.arc <= 0) {
          weaponTimers.arc = Math.max(0.62, (1.68 - (arcLv - 1) * 0.24) / st.atkSpdMul)
          var chains = arcLv >= 5 ? 2 : 1
          var maxBounces = arcLv >= 5 ? 9 : (3 + arcLv)
          var arcDmg = 30 + arcLv * 12
          var boltW = 3.2 * weaponSizeScale(arcLv)
          for (var c = 0; c < chains; c++) {
            var first = findAutoTarget(480)
            if (!first) break
            var visited = [first]
            addBolt(player.x, player.y, first.x, first.y, arcLv >= 5 ? '#a8f8ff' : '#6df2ff', boltW)
            damageEnemy(first, enemies.indexOf(first), arcDmg, 0, 0, false, 'relic_arc_pedal')
            var cur = first
            for (var b = 1; b < maxBounces; b++) {
              var next = null, nd = 245
              for (var k = 0; k < enemies.length; k++) {
                var cand = enemies[k]
                if (!cand || cand.hp <= 0 || visited.indexOf(cand) !== -1) continue
                var d = hypot(cand.x - cur.x, cand.y - cur.y)
                if (d < nd) { nd = d; next = cand }
              }
              if (!next) break
              visited.push(next)
              addBolt(cur.x, cur.y, next.x, next.y, arcLv >= 5 ? '#a8f8ff' : '#6df2ff', boltW * 0.88)
              if (arcLv >= 5) blasts.push({ x: next.x, y: next.y, r: 52, color: '#8ef8ff', life: 0.18, maxLife: 0.18 })
              damageEnemy(next, enemies.indexOf(next), arcDmg * 0.94, 0, 0, false, 'relic_arc_pedal')
              cur = next
            }
          }
        }
      }

      /* 6. LIVE 悬浮音箱（连锁弹跳弹型） */
      var ampLv = relicLv('amp_turret')
      if (ampLv > 0 && enemies.length > 0) {
        weaponTimers.amp -= dt
        if (weaponTimers.amp <= 0) {
          weaponTimers.amp = Math.max(0.38, (1.08 - (ampLv - 1) * 0.15) / st.atkSpdMul)
          var drones = ampLv >= 5 ? 3 : (ampLv >= 3 ? 2 : 1)
          var bounces = ampLv >= 5 ? 6 : (2 + ampLv)
          var noteR = 8 * weaponSizeScale(ampLv)
          for (var d = 0; d < drones; d++) {
            var aOff = elapsed * 2.2 + (Math.PI * 2 * d) / drones
            var ax = player.x + Math.cos(aOff) * 44, ay = player.y + Math.sin(aOff) * 44
            var near = enemies[0], bd = 9999
            for (var ai = 0; ai < enemies.length; ai++) {
              if (!enemies[ai]) continue
              var ad = hypot(enemies[ai].x - ax, enemies[ai].y - ay)
              if (ad < bd) { bd = ad; near = enemies[ai] }
            }
            if (!near) continue
            var aang = Math.atan2(near.y - ay, near.x - ax)
            projectiles.push({
              fromPlayer: true, kind: 'bounceNote', sourceKey: 'relic_amp_turret',
              x: ax, y: ay, vx: Math.cos(aang) * 580, vy: Math.sin(aang) * 580,
              r: noteR, dmg: 28 + ampLv * 10,
              life: 1.9, bounces: bounces, splitOnEnd: ampLv >= 5,
              color: ampLv >= 5 ? '#a8f0ff' : '#78d4ff', trail: []
            })
          }
        }
      }

      /* 7. 月下天罚落雷（定点轰炸型） */
      var keysLv = relicLv('sakiko_keys')
      if (keysLv > 0 && enemies.length > 0) {
        weaponTimers.keys -= dt
        if (weaponTimers.keys <= 0) {
          weaponTimers.keys = Math.max(0.95, (2.15 - (keysLv - 1) * 0.26) / st.atkSpdMul)
          var strikes = keysLv >= 5 ? 6 : keysLv
          var kRad = (62 * weaponSizeScale(keysLv)) * st.reachMul
          var kDmg = 52 + keysLv * 18
          var kWidth = 4.2 * weaponSizeScale(keysLv)
          for (var ks = 0; ks < strikes; ks++) {
            (function (idx) {
              delayedActions.push({
                timer: idx * 0.08,
                fn: function () {
                  if (stagePhase !== 'combat' || enemies.length === 0) return
                  var te = enemies[Math.floor(Math.random() * enemies.length)]
                  if (!te) return
                  addBolt(te.x, Math.max(0, te.y - 360), te.x, te.y, keysLv >= 5 ? '#d0ecff' : '#9ed2ff', kWidth)
                  blasts.push({ x: te.x, y: te.y, r: kRad, color: '#9ed2ff', life: 0.28, maxLife: 0.28, rune: true })
                  addDecal(te.x, te.y, kRad * 0.65, '#9ed2ff', 1.5, true)
                  for (var ke = enemies.length - 1; ke >= 0; ke--) {
                    var enK = enemies[ke]
                    if (!enK) continue
                    if (hypot(enK.x - te.x, enK.y - te.y) <= kRad + enK.r) {
                      damageEnemy(enK, ke, kDmg, 0, 0, keysLv >= 5, 'relic_sakiko_keys')
                    }
                  }
                }
              })
            })(ks)
          }
        }
      }

      /* 8. 聚光激光炮台（定点轰炸型） */
      var lasLv = relicLv('live_ticket')
      if (lasLv > 0 && enemies.length > 0) {
        weaponTimers.laser -= dt
        if (weaponTimers.laser <= 0) {
          weaponTimers.laser = Math.max(1.05, (2.35 - (lasLv - 1) * 0.28) / st.atkSpdMul)
          var beams = lasLv >= 5 ? 4 : (lasLv >= 4 ? 3 : lasLv >= 2 ? 2 : 1)
          var bRad = (56 * weaponSizeScale(lasLv)) * st.reachMul
          var bDmg = 56 + lasLv * 20
          for (var lb = 0; lb < beams; lb++) {
            var targetL = enemies[Math.floor(Math.random() * enemies.length)]
            if (!targetL) break
            laserBeams.push({
              x: targetL.x, y: targetL.y, r: bRad, dmg: bDmg,
              charge: 0.32, maxCharge: 0.32, fired: false, life: 0.28, maxLife: 0.28,
              evolved: lasLv >= 5
            })
          }
        }
      }
      for (var lbi = laserBeams.length - 1; lbi >= 0; lbi--) {
        var bm = laserBeams[lbi]
        if (!bm.fired) {
          bm.charge -= dt
          if (bm.charge <= 0) {
            bm.fired = true
            blasts.push({ x: bm.x, y: bm.y, r: bm.r, color: bm.evolved ? '#ffe28a' : '#ff7ec4', life: 0.3, maxLife: 0.3, rune: true })
            if (bm.evolved) shake = Math.max(shake, 5)
            for (var le = enemies.length - 1; le >= 0; le--) {
              var enL = enemies[le]
              if (!enL) continue
              if (hypot(enL.x - bm.x, enL.y - bm.y) <= bm.r + enL.r) {
                damageEnemy(enL, le, bm.dmg, 0, 0, bm.evolved, 'relic_live_ticket')
              }
            }
          }
        } else {
          bm.life -= dt
          if (bm.life <= 0) laserBeams.splice(lbi, 1)
        }
      }
    }

    /* =====================================================================
       敌方弹幕与近战怪潮 AI（80%+ 近战碰撞 + 软排斥队列）
       ===================================================================== */
    function fireEnemySpike(x, y, ang, speed, kind) {
      var mul = stageNum > 20 ? 1.26 : stageNum > 10 ? 1.16 : 1.04
      projectiles.push({
        fromPlayer: false, kind: kind || 'spike',
        x: x, y: y, vx: Math.cos(ang) * speed * mul, vy: Math.sin(ang) * speed * mul,
        r: 9, life: 3.4, color: '#ff1755', trail: []
      })
    }

    function updateEnemies(dt) {
      var n = enemies.length
      // 软排斥避免高密度怪潮全部叠成一个点
      for (var s1 = 0; s1 < n; s1++) {
        var a = enemies[s1]
        for (var s2 = s1 + 1; s2 < Math.min(n, s1 + 12); s2++) {
          var b = enemies[s2]
          var dxS = a.x - b.x, dyS = a.y - b.y
          var minD = a.r + b.r - 2
          var d2 = dxS * dxS + dyS * dyS
          if (d2 > 0.01 && d2 < minD * minD) {
            var dS = Math.sqrt(d2)
            var push = (minD - dS) * 0.35
            var nx = (dxS / dS) * push, ny = (dyS / dS) * push
            a.x += nx; a.y += ny; b.x -= nx; b.y -= ny
          }
        }
      }

      for (var i = enemies.length - 1; i >= 0; i--) {
        var e = enemies[i]
        if (e.flash > 0) e.flash -= dt
        if (e.slowTimer > 0) e.slowTimer -= dt
        var edt = e.slowTimer > 0 ? dt * 0.62 : dt
        var dx = player.x - e.x, dy = player.y - e.y, dist = hypot(dx, dy) || 1, ang = Math.atan2(dy, dx)

        if (e.type === 'slime' || e.type === 'mini' || e.type === 'splitter') {
          e.aiTimer -= edt
          if (e.aiTimer <= 0) {
            e.vx += (dx / dist) * 235; e.vy += (dy / dist) * 235
            e.aiTimer = (e.type === 'mini' ? 0.65 : 0.92) + Math.random() * 0.35
          } else {
            e.vx += (dx / dist) * e.speed * edt * 2.5; e.vy += (dy / dist) * e.speed * edt * 2.5
          }
          e.vx *= 0.91; e.vy *= 0.91
        } else if (e.type === 'bat') {
          var wave = Math.sin(elapsed * 7.2 + e.phase) * 0.6
          var bAng = ang + wave
          e.vx += (Math.cos(bAng) * e.speed - e.vx) * Math.min(1, edt * 6.5)
          e.vy += (Math.sin(bAng) * e.speed - e.vy) * Math.min(1, edt * 6.5)
        } else if (e.type === 'goblin') {
          e.aiTimer -= edt
          if (e.aiTimer <= 0) { e.strafeDir = -e.strafeDir; e.vx += (dx / dist) * 220; e.vy += (dy / dist) * 220; e.aiTimer = 0.9 + Math.random() * 0.45 }
          var sAng = ang + e.strafeDir * (dist > 130 ? 0.42 : 0.1)
          e.vx += Math.cos(sAng) * e.speed * edt * 3.0; e.vy += Math.sin(sAng) * e.speed * edt * 3.0
          e.vx *= 0.9; e.vy *= 0.9
        } else if (e.type === 'knight') {
          if (e.state === 'march') {
            e.vx += (dx / dist) * e.speed * edt * 2.9; e.vy += (dy / dist) * e.speed * edt * 2.9
            e.vx *= 0.9; e.vy *= 0.9; e.aiTimer -= edt
            if (e.aiTimer <= 0 && dist < 240) { e.state = 'charge'; e.aimAng = ang; e.dashTimer = 0.34; e.vx = Math.cos(ang) * 320; e.vy = Math.sin(ang) * 320 }
          } else {
            e.dashTimer -= edt
            if (e.dashTimer <= 0) { e.state = 'march'; e.aiTimer = 2.1; e.vx *= 0.35; e.vy *= 0.35 }
          }
        } else if (e.type === 'bomber') {
          e.vx += (dx / dist) * e.speed * edt * 3.3; e.vy += (dy / dist) * e.speed * edt * 3.3
          e.vx *= 0.91; e.vy *= 0.91
          if (dist < 76) {
            e.fuse += edt
            if (e.fuse >= 0.45) { hazards.push({ x: e.x, y: e.y, r: 68, timer: 0.48, maxTimer: 0.48 }); enemies.splice(i, 1); continue }
          }
        } else if (e.type === 'golem') {
          // 重装近战冲撞巨像（无弹幕刷屏，改为近身踏地红圈预警）
          e.vx += (dx / dist) * e.speed * edt * 2.6; e.vy += (dy / dist) * e.speed * edt * 2.6
          e.vx *= 0.9; e.vy *= 0.9; e.aiTimer -= edt
          if (e.aiTimer <= 0 && dist < 220) {
            hazards.push({ x: e.x, y: e.y, r: 74, timer: 0.85, maxTimer: 0.85 })
            e.aiTimer = 2.8 + Math.random() * 0.5
          }
        } else if (e.type === 'stalker') {
          if (e.state === 'chase') {
            e.vx += (dx / dist) * e.speed * edt * 3.0; e.vy += (dy / dist) * e.speed * edt * 3.0; e.vx *= 0.9; e.vy *= 0.9; e.aiTimer -= edt
            if (e.aiTimer <= 0 && dist < 380) { e.state = 'telegraph'; e.aimAng = ang; e.dashTimer = 0.48; e.vx = 0; e.vy = 0 }
          } else if (e.state === 'telegraph') {
            e.dashTimer -= edt
            if (e.dashTimer <= 0) { e.state = 'dash'; e.dashTimer = 0.28; e.vx = Math.cos(e.aimAng) * 530; e.vy = Math.sin(e.aimAng) * 530 }
          } else {
            e.dashTimer -= edt
            if (e.dashTimer <= 0) { e.state = 'chase'; e.aiTimer = 1.25; e.vx *= 0.3; e.vy *= 0.3 }
          }
        } else if (e.type === 'skeleton' || e.type === 'wisp') {
          var sDes = dist < 210 ? -0.6 : dist > 350 ? 1 : 0
          e.vx += ((dx / dist) * sDes * e.speed - (dy / dist) * 44) * edt * 3
          e.vy += ((dy / dist) * sDes * e.speed + (dx / dist) * 44) * edt * 3
          e.vx *= 0.91; e.vy *= 0.91; e.aiTimer -= edt
          if (e.aiTimer <= 0 && dist < 540) {
            fireEnemySpike(e.x, e.y, ang, e.type === 'skeleton' ? 275 : 235, 'spike')
            e.aiTimer = 2.1 + Math.random() * 0.55
          }
        } else if (e.type === 'mage') {
          var mDes = dist < 240 ? -0.6 : dist > 380 ? 1 : 0
          e.vx += ((dx / dist) * mDes * e.speed - (dy / dist) * 46) * edt * 2.8
          e.vy += ((dy / dist) * mDes * e.speed + (dx / dist) * 46) * edt * 2.8
          e.vx *= 0.92; e.vy *= 0.92; e.aiTimer -= edt
          if (e.aiTimer <= 0 && dist < 560) {
            e.castIdx = (e.castIdx + 1) % 2
            if (e.castIdx === 1) {
              hazards.push({ x: clamp(player.x, PLAY_MIN_X + 40, PLAY_MAX_X - 40), y: clamp(player.y, PLAY_MIN_Y + 40, PLAY_MAX_Y - 40), r: 58, timer: 1.05, maxTimer: 1.05 })
            } else {
              fireEnemySpike(e.x, e.y, ang - 0.18, 224, 'blade')
              fireEnemySpike(e.x, e.y, ang + 0.18, 224, 'blade')
            }
            e.aiTimer = 2.4 + Math.random() * 0.5
          }
        } else if (e.type === 'turret') {
          var inside = e.x > PLAY_MIN_X + 74 && e.x < PLAY_MAX_X - 74 && e.y > PLAY_MIN_Y + 74 && e.y < PLAY_MAX_Y - 74
          if (!inside) {
            var cAng = Math.atan2(CENTER_Y - e.y, CENTER_X - e.x)
            e.vx = Math.cos(cAng) * e.speed; e.vy = Math.sin(cAng) * e.speed
          } else {
            e.vx = 0; e.vy = 0; e.rot += edt * 1.05; e.aiTimer -= edt
            if (e.aiTimer <= 0 && dist < 580) {
              for (var a4 = 0; a4 < 4; a4++) fireEnemySpike(e.x, e.y, e.rot + (Math.PI * 2 * a4) / 4, 195, 'blade')
              e.aiTimer = 1.95
            }
          }
        } else if (e.type === 'midboss' || e.type === 'boss') {
          var isFinal = e.type === 'boss'
          if (isFinal && !e.phase2 && e.hp <= e.maxHp * 0.5) {
            e.phase2 = true; shake = 10
            showStageIntroBanner('PHASE 2', e.name + ' 进入狂想二阶段！', 1.6)
            blasts.push({ x: e.x, y: e.y, r: 165, color: '#ff1755', life: 0.4, maxLife: 0.4 })
          }
          if (e.state === 'chase') {
            e.vx += (dx / dist) * e.speed * edt * 2.7; e.vy += (dy / dist) * e.speed * edt * 2.7; e.vx *= 0.9; e.vy *= 0.9; e.aiTimer -= edt
            if (e.aiTimer <= 0) {
              e.pattern = (e.pattern + 1) % 4
              if (e.pattern === 0) {
                var cnt = isFinal ? (e.phase2 ? 5 : 4) : 3
                for (var k = 0; k < cnt; k++) fireEnemySpike(e.x, e.y, ang + (k - (cnt - 1) * 0.5) * 0.24, e.phase2 ? 265 : 235, 'blade')
                e.aiTimer = e.phase2 ? 1.05 : 1.3
              } else if (e.pattern === 1) {
                e.state = 'telegraph'; e.aimAng = ang; e.dashTimer = 0.50; e.vx = 0; e.vy = 0
              } else if (e.pattern === 2) {
                var rn = isFinal ? (e.phase2 ? 10 : 8) : 7
                for (var m = 0; m < rn; m++) fireEnemySpike(e.x, e.y, (Math.PI * 2 * m) / rn + elapsed, 205, 'spike')
                e.aiTimer = e.phase2 ? 1.1 : 1.35
              } else {
                hazards.push({ x: clamp(player.x, PLAY_MIN_X + 50, PLAY_MAX_X - 50), y: clamp(player.y, PLAY_MIN_Y + 50, PLAY_MAX_Y - 50), r: 64, timer: 1.0, maxTimer: 1.0 })
                if (e.phase2) hazards.push({ x: clamp(player.x + 115, PLAY_MIN_X + 50, PLAY_MAX_X - 50), y: clamp(player.y - 68, PLAY_MIN_Y + 50, PLAY_MAX_Y - 50), r: 58, timer: 1.1, maxTimer: 1.1 })
                e.aiTimer = 1.15
              }
            }
          } else if (e.state === 'telegraph') {
            e.dashTimer -= edt
            if (e.dashTimer <= 0) { e.state = 'dash'; e.dashTimer = 0.34; var ds = e.phase2 ? 540 : 480; e.vx = Math.cos(e.aimAng) * ds; e.vy = Math.sin(e.aimAng) * ds }
          } else {
            e.dashTimer -= edt
            if (e.dashTimer <= 0) { e.state = 'chase'; e.aiTimer = 1.1; e.vx *= 0.25; e.vy *= 0.25 }
          }
        }

        e.x += e.vx * edt; e.y += e.vy * edt
        resolveWorldCollision(e, false)
        if (hypot(player.x - e.x, player.y - e.y) < player.r + e.r - 4) {
          // 基准：满血可承受 5~6 次普通小怪碰撞
          var contactDmg = (e.type === 'boss' || e.type === 'midboss') ? 24
            : (e.type === 'golem' || e.type === 'knight') ? 20
            : (e.type === 'bat' || e.type === 'mini') ? 13 : 16
          damagePlayer(e.x, e.y, contactDmg)
        }
      }
    }

    /* =====================================================================
       主帧更新
       ===================================================================== */
    function step(rawDt) {
      audio.updateBgmFades(rawDt)
      if (state !== 'playing' || !player) return

      var dt = rawDt
      if (clearSlowmoTimer > 0) {
        clearSlowmoTimer = Math.max(0, clearSlowmoTimer - rawDt)
        dt = rawDt * 0.26
      }

      elapsed += dt
      if (stagePhase === 'combat') runElapsed += dt
      if (shake > 0) shake = Math.max(0, shake - rawDt * 28)
      if (hurtVignette > 0) hurtVignette = Math.max(0, hurtVignette - rawDt)
      if (clearBannerTimer > 0) {
        clearBannerTimer -= rawDt
        if (clearBannerTimer <= 0 && elClearBanner) elClearBanner.hidden = true
      }
      if (stageIntroTimer > 0) {
        stageIntroTimer -= rawDt
        if (stageIntroTimer <= 0 && elStageIntro) elStageIntro.hidden = true
      }
      if (hitstop > 0) { hitstop -= rawDt; return }

      /* 过关演出计时 -> 1 秒后中央天降星音器材店 */
      if (stagePhase === 'clearing') {
        clearDelayTimer -= rawDt
        if (clearDelayTimer <= 0) spawnCenterShopEntity()
      }
      if (clearWave) {
        clearWave.life -= rawDt
        clearWave.r = clearWave.maxR * (1 - Math.max(0, clearWave.life / clearWave.maxLife))
        if (clearWave.life <= 0) clearWave = null
      }

      var st = getStats()
      if (lifestealCd > 0) lifestealCd = Math.max(0, lifestealCd - dt)
      if (stagePhase === 'combat' && st.regenStacks > 0) {
        regenTimer -= dt
        if (regenTimer <= 0) {
          regenTimer = 5.0
          if (player.hp < player.maxHp) {
            var rHeal = 3 * st.regenStacks
            player.hp = Math.min(player.maxHp, player.hp + rHeal)
            renderVitals()
            floatTexts.push({ x: player.x, y: player.y - 28, text: '应援 +' + rHeal + ' HP', color: '#7cf5a8', life: 0.9, maxLife: 0.9 })
          }
        }
      }
      if (player.invuln > 0) player.invuln -= dt
      if (player.hurtTimer > 0) player.hurtTimer -= dt
      if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt)
      if (player.atkCd > 0) player.atkCd -= dt
      if (player.atkAnim > 0) player.atkAnim -= dt
      if (player.weaponTimer > 0) player.weaponTimer = Math.max(0, player.weaponTimer - dt)
      if (player.bowRecoil > 0) player.bowRecoil = Math.max(0, player.bowRecoil - dt)
      if (player.bowAura > 0) player.bowAura = Math.max(0, player.bowAura - dt)
      if (player.staffLift > 0) player.staffLift = Math.max(0, player.staffLift - dt)
      if (player.mutsumiUltBowTimer > 0) player.mutsumiUltBowTimer = Math.max(0, player.mutsumiUltBowTimer - dt)
      if (player.mutsumiUltBuff > 0) player.mutsumiUltBuff = Math.max(0, player.mutsumiUltBuff - dt)
      if (player.sakikoUltTimer > 0) player.sakikoUltTimer = Math.max(0, player.sakikoUltTimer - dt)
      if (player.comboReset > 0) { player.comboReset -= dt; if (player.comboReset <= 0) player.combo = 0 }
      player.pianoOrbitAng += dt * (player.sakikoUltTimer > 0 ? 5.8 : 1.45)

      /* 若叶睦弓弦拉满蓄力过渡 */
      if (player.charId === 'mutsumi') {
        if (lockedTarget && player.bowRecoil <= 0 && stagePhase === 'combat') {
          player.bowDraw = Math.min(1, player.bowDraw + dt * 4.5 * st.atkSpdMul)
        } else {
          player.bowDraw = Math.max(0, player.bowDraw - dt * 6)
        }
      }

      /* 千早爱音大招 360° 巨剑旋风斩持续判定 */
      if (player.ultSpinTimer > 0) {
        player.ultSpinTimer = Math.max(0, player.ultSpinTimer - dt)
        player.aim += dt * 16.5
        if (Math.floor(elapsed * 22) !== Math.floor((elapsed - dt) * 22)) {
          slashes.push({ x: player.x, y: player.y, ang: player.aim, reach: 175 * st.reachMul, arcHalf: 2.3, combo: 2, dir: 1, color: '#ff4fa3', life: 0.16, maxLife: 0.16 })
          for (var ue = enemies.length - 1; ue >= 0; ue--) {
            var enU = enemies[ue]
            if (!enU) continue
            if (hypot(enU.x - player.x, enU.y - player.y) <= 180 * st.reachMul + enU.r) {
              var ua = Math.atan2(enU.y - player.y, enU.x - player.x)
              damageEnemy(enU, ue, 36, Math.cos(ua) * 220, Math.sin(ua) * 220, true, 'ult')
            }
          }
          for (var up = projectiles.length - 1; up >= 0; up--) {
            if (!projectiles[up].fromPlayer && hypot(projectiles[up].x - player.x, projectiles[up].y - player.y) < 190 * st.reachMul) {
              spawnSparks(projectiles[up].x, projectiles[up].y, '#ffe596', 5)
              projectiles.splice(up, 1)
            }
          }
        }
      }

      /* 武器动态残影队列（0.18~0.24s） */
      if (player.weaponTimer > 0 || player.ultSpinTimer > 0) {
        var curAng = player.ultSpinTimer > 0
          ? player.aim
          : (player.weaponFrom + (player.weaponTo - player.weaponFrom) * (1 - player.weaponTimer / Math.max(0.01, player.weaponDur)))
        player.weaponTrail.push({ x: player.x, y: player.y, ang: curAng, scale: player.ultSpinTimer > 0 ? 2.5 : 1.0, life: 0.22, maxLife: 0.22 })
      }
      for (var wti = player.weaponTrail.length - 1; wti >= 0; wti--) {
        player.weaponTrail[wti].life -= dt
        if (player.weaponTrail[wti].life <= 0) player.weaponTrail.splice(wti, 1)
      }

      /* 延迟动作（祥子三连和弦、大招节拍音柱等） */
      for (var dai = delayedActions.length - 1; dai >= 0; dai--) {
        delayedActions[dai].timer -= dt
        if (delayedActions[dai].timer <= 0) {
          var fn = delayedActions[dai].fn
          delayedActions.splice(dai, 1)
          fn()
        }
      }

      /* 战斗阶段：大招自然充能 + 倒计时 + 刷怪 */
      if (stagePhase === 'combat') {
        player.energy = Math.min(100, player.energy + dt * 4.5 * st.chargeMul)
        stageElapsed += dt
        var isEndless = stageNum > 20, isHard = stageNum > 10 && stageNum <= 20
        if (isEndless) {
          endlessElapsed += dt
          endlessBossTimer -= dt
          if (endlessBossTimer <= 0) {
            endlessBossTimer = 45
            var scE = getCurrentScales()
            var bp = pickSpawnPos()
            enemies.push(makeEnemy({ type: endlessElapsed > 90 ? 'boss' : 'midboss', x: bp.x, y: bp.y }, scE.hpScale * 0.85, scE.spdScale, true))
            showStageIntroBanner('ENDLESS BOSS', '深渊首领跨界降临！', 1.7)
            updateBossBar()
          }
          endlessHealTimer -= dt
          if (endlessHealTimer <= 0) {
            endlessHealTimer = 60
            addScore(320, player.x, player.y - 26, '坚持 +320')
            if (player.hp < player.maxHp) { player.hp = Math.min(player.maxHp, player.hp + 20); renderVitals() }
          }
        } else if (curTpl && curTpl.bossType) {
          if (!bossSpawned) {
            stageTimer -= dt
            if (stageTimer <= 0) { stageTimer = 0; spawnBossForStage() }
          }
        } else {
          stageTimer -= dt
          if (stageTimer <= 0) { stageTimer = 0; pendingStageClear = true }
        }

        if (stagePhase === 'combat') {
          spawnTimer -= dt
          if (spawnTimer <= 0) {
            spawnRandomBatch()
            var baseInt = curTpl ? curTpl.spawnInterval : 0.6
            baseInt *= Math.max(0.68, 1 - stageElapsed * 0.006)
            if (bossSpawned) baseInt *= 1.38
            else if (isHard) baseInt *= 0.85
            else if (isEndless) baseInt = Math.max(0.42, 0.62 - Math.log1p(endlessElapsed / 50) * 0.12)
            spawnTimer = baseInt * (0.85 + Math.random() * 0.3)
          }
        }
      }

      /* 1.0 秒刷怪红叉预警倒计时结束 -> 生成怪物 */
      for (var rfi = spawnRifts.length - 1; rfi >= 0; rfi--) {
        var rf = spawnRifts[rfi]; rf.timer -= dt
        if (rf.timer <= 0) {
          var scR = getCurrentScales()
          enemies.push(makeEnemy({ type: rf.type, x: rf.x, y: rf.y }, scR.hpScale, scR.spdScale, scR.isHard))
          spawnSparks(rf.x, rf.y, '#ff2a85', 5)
          spawnRifts.splice(rfi, 1)
        }
      }

      /* 独立自动武装更新 */
      updateAutonomousWeapons(dt)

      /* 玩家移动（键盘 + 左半屏浮动摇杆） */
      if (player.dashTime > 0) {
        player.dashTime -= dt; player.vx = player.dashDx * 600; player.vy = player.dashDy * 600
        ghosts.push({ x: player.x, y: player.y, facing: player.facing, life: 0.2, maxLife: 0.2 })
      } else {
        var mx = 0, my = 0
        if (keys.KeyW || keys.ArrowUp) my -= 1
        if (keys.KeyS || keys.ArrowDown) my += 1
        if (keys.KeyA || keys.ArrowLeft) mx -= 1
        if (keys.KeyD || keys.ArrowRight) mx += 1
        if (Math.abs(joyVec.x) > 0.06 || Math.abs(joyVec.y) > 0.06) { mx = joyVec.x; my = joyVec.y }
        var mlen = hypot(mx, my)
        if (mlen > 0.01) {
          mx /= mlen; my /= mlen
          player.vx += (mx * st.speed - player.vx) * Math.min(1, dt * 16)
          player.vy += (my * st.speed - player.vy) * Math.min(1, dt * 16)
          player.walkPhase += dt * 14
          if (!lockedTarget && player.ultSpinTimer <= 0) {
            player.aim = Math.atan2(my, mx)
            if (Math.abs(mx) > 0.1) player.facing = mx > 0 ? 1 : -1
          }
        } else {
          player.vx *= Math.pow(0.001, dt); player.vy *= Math.pow(0.001, dt)
        }
      }

      player.x += player.vx * dt; player.y += player.vy * dt
      resolveWorldCollision(player, true)

      /* 全屏镜头平滑跟随 */
      var targetCamX = WORLD_W > visW ? clamp(player.x - visW * 0.5, 0, WORLD_W - visW) : (WORLD_W - visW) * 0.5
      var targetCamY = WORLD_H > visH ? clamp(player.y - visH * 0.5, 0, WORLD_H - visH) : (WORLD_H - visH) * 0.5
      var camLerp = 1 - Math.pow(0.0003, dt)
      camX += (targetCamX - camX) * camLerp
      camY += (targetCamY - camY) * camLerp

      /* 中央幕间商店落地弹跳动画 & 玩家踏入光圈触发 */
      if (shopEntity) {
        if (!shopEntity.landed) {
          shopEntity.dropVel += 2800 * dt
          shopEntity.dropY += shopEntity.dropVel * dt
          if (shopEntity.dropY >= 0) {
            shopEntity.dropY = 0
            shopEntity.landed = true
            shopEntity.bounceScaleY = 0.72
            shake = Math.max(shake, 7)
            spawnSparks(shopEntity.x, shopEntity.y, '#ffe89c', 20)
            blasts.push({ x: shopEntity.x, y: shopEntity.y, r: 105, color: '#ffe89c', life: 0.35, maxLife: 0.35, rune: true })
          }
        } else {
          shopEntity.bounceScaleY += (1 - shopEntity.bounceScaleY) * Math.min(1, dt * 12)
          if (shopEntity.beamLife > 0) shopEntity.beamLife = Math.max(0, shopEntity.beamLife - dt)
          var dShop = hypot(player.x - shopEntity.x, player.y - shopEntity.y)
          if (dShop > 96) shopEntity.insideLock = false
          else if (dShop < 78 && !shopEntity.insideLock && state === 'playing') {
            openShopModal()
            return
          }
        }
      }

      /* 自动锁敌与普攻 */
      if (stagePhase === 'combat') {
        var ch = CHARS[player.charId]
        var lockRange = ch.autoRange * (player.charId === 'anon' ? st.reachMul : 1)
        lockedTarget = player.charId === 'sakiko' ? findDensestTarget(lockRange) : findAutoTarget(lockRange)
        var atkTarget = lockedTarget
        if (!atkTarget && player.charId === 'anon') atkTarget = findNearEnemyBullet(145 * st.reachMul)
        if (atkTarget && player.ultSpinTimer <= 0) {
          player.aim = Math.atan2(atkTarget.y - player.y, atkTarget.x - player.x)
          if (Math.abs(atkTarget.x - player.x) > 6) player.facing = atkTarget.x >= player.x ? 1 : -1
          if (player.atkCd <= 0) fireAutoAttack(atkTarget)
        }
      }

      /* 祥子琴键法阵延时降柱 */
      for (var pzi = pianoZones.length - 1; pzi >= 0; pzi--) {
        pianoZones[pzi].timer -= dt
        if (pianoZones[pzi].timer <= 0) {
          var z = pianoZones[pzi]
          pianoZones.splice(pzi, 1)
          detonateSakikoZone(z)
        }
      }

      /* 敌方地面红圈落雷 */
      if (hazardLevel > 0 && stagePhase === 'combat' && enemies.length > 0) {
        hazardTimer -= dt
        if (hazardTimer <= 0) {
          hazards.push({
            x: clamp(player.x + (Math.random() - 0.5) * 240, PLAY_MIN_X + 54, PLAY_MAX_X - 54),
            y: clamp(player.y + (Math.random() - 0.5) * 200, PLAY_MIN_Y + 54, PLAY_MAX_Y - 54),
            r: 56, timer: 1.1, maxTimer: 1.1
          })
          hazardTimer = Math.max(2.1, 4.0 - hazardLevel * 0.5)
        }
      }
      for (var hi = hazards.length - 1; hi >= 0; hi--) {
        var hz = hazards[hi]; hz.timer -= dt
        if (hz.timer <= 0) {
          blasts.push({ x: hz.x, y: hz.y, r: hz.r, color: '#ff1755', life: 0.28, maxLife: 0.28 })
          bolts.push({ pts: makeLightningPoints(hz.x, Math.max(0, hz.y - 220), hz.x, hz.y, 7, 22), color: '#ff2a85', width: 4.5, life: 0.22, maxLife: 0.22 })
          addDecal(hz.x, hz.y, hz.r * 0.65, '#ff1755', 1.8, false)
          if (hypot(player.x - hz.x, player.y - hz.y) <= hz.r + player.r - 6) damagePlayer(hz.x, hz.y, 24)
          hazards.splice(hi, 1)
        }
      }

      if (stagePhase === 'combat') updateEnemies(dt)

      /* 弹道更新（含爱音月牙波、睦翡翠箭/光束、悬浮音箱弹跳球） */
      for (var pi = projectiles.length - 1; pi >= 0; pi--) {
        var pr = projectiles[pi]
        if (pr.trail) { pr.trail.push({ x: pr.x, y: pr.y }); if (pr.trail.length > (pr.fromPlayer ? 11 : 6)) pr.trail.shift() }
        pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt
        var ignorePillar = pr.kind === 'crescent' || pr.kind === 'emeraldBeam'
        if (pr.life <= 0 || (!ignorePillar && pointHitsPillar(pr.x, pr.y, pr.r * 0.5))) {
          spawnSparks(pr.x, pr.y, pr.color, 3)
          projectiles.splice(pi, 1); continue
        }
        if (pr.fromPlayer) {
          if (!pr.hitIds) pr.hitIds = []
          var removePr = false
          for (var ei2 = enemies.length - 1; ei2 >= 0; ei2--) {
            var en = enemies[ei2]
            if (!en || pr.hitIds.indexOf(en) !== -1) continue
            if (hypot(en.x - pr.x, en.y - pr.y) < en.r + pr.r) {
              pr.hitIds.push(en)
              damageEnemy(en, ei2, pr.dmg, pr.vx * 0.16, pr.vy * 0.16, pr.forceCrit, pr.sourceKey || 'basic')
              if (pr.kind === 'bounceNote' && (pr.bounces || 0) > 0) {
                pr.bounces--
                // 弹跳至附近未命中敌人
                var nextT = null, nd2 = 280
                for (var bi3 = 0; bi3 < enemies.length; bi3++) {
                  var candB = enemies[bi3]
                  if (candB === en || candB.hp <= 0 || pr.hitIds.indexOf(candB) !== -1) continue
                  var db = hypot(candB.x - pr.x, candB.y - pr.y)
                  if (db < nd2) { nd2 = db; nextT = candB }
                }
                if (nextT) {
                  var bang = Math.atan2(nextT.y - pr.y, nextT.x - pr.x)
                  pr.vx = Math.cos(bang) * 580; pr.vy = Math.sin(bang) * 580
                } else {
                  removePr = true
                }
                break
              } else if ((pr.pierce || 0) > 0) {
                pr.pierce--
              } else {
                if (pr.splitOnEnd) {
                  for (var sn = 0; sn < 2; sn++) {
                    var sna = Math.random() * Math.PI * 2
                    projectiles.push({ fromPlayer: true, kind: 'star', sourceKey: pr.sourceKey, x: pr.x, y: pr.y, vx: Math.cos(sna) * 440, vy: Math.sin(sna) * 440, r: 7, dmg: 18, life: 0.65, pierce: 1, color: '#a8f0ff', trail: [] })
                  }
                }
                removePr = true; break
              }
            }
          }
          if (removePr) projectiles.splice(pi, 1)
        } else {
          if (hypot(player.x - pr.x, player.y - pr.y) < player.r + pr.r - 3) {
            damagePlayer(pr.x, pr.y, pr.kind === 'blade' ? 19 : 16)
            projectiles.splice(pi, 1)
          }
        }
      }

      /* 硬核掉落物拾取（仅在拾取范围内吸取，全图吸附仅由磁铁道具触发） */
      var pickR = st.pickupRange
      var xpGained = false
      for (var xi = xpGems.length - 1; xi >= 0; xi--) {
        var gm = xpGems[xi]; gm.life -= dt
        if (gm.life <= 0) { xpGems.splice(xi, 1); continue }
        var gdx = player.x - gm.x, gdy = player.y - gm.y, gd = hypot(gdx, gdy) || 1
        if (gm.magnet) {
          gm.vx = (gdx / gd) * 620; gm.vy = (gdy / gd) * 620
        } else if (gd < pickR) {
          gm.vx = (gdx / gd) * 420; gm.vy = (gdy / gd) * 420
        } else {
          gm.vx *= Math.pow(0.06, dt); gm.vy *= Math.pow(0.06, dt)
        }
        gm.x = clamp(gm.x + gm.vx * dt, PLAY_MIN_X + 12, PLAY_MAX_X - 12)
        gm.y = clamp(gm.y + gm.vy * dt, PLAY_MIN_Y + 12, PLAY_MAX_Y - 12)
        if (gd < player.r + 14) {
          player.xp += gm.xp; xpGained = true; audio.gem()
          spawnSparks(gm.x, gm.y, gm.big ? '#ffe89c' : '#8ef0ff', 3)
          xpGems.splice(xi, 1)
          var lvlGuard = 0
          while (player.xp >= player.xpNeed && lvlGuard++ < 50) {
            player.xp -= player.xpNeed; player.level++; player.xpNeed = xpToNext(player.level)
            pendingLevelUps++
            floatTexts.push({ x: player.x, y: player.y - 30, text: 'LV ' + player.level + ' UP!', color: '#8ef0ff', life: 1.2, maxLife: 1.2 })
          }
        }
      }
      if (xpGained) updateXpBar()

      var goldGained = false
      for (var ci = goldCoins.length - 1; ci >= 0; ci--) {
        var cn = goldCoins[ci]; cn.life -= dt
        if (cn.life <= 0) { goldCoins.splice(ci, 1); continue }
        var cdx = player.x - cn.x, cdy = player.y - cn.y, cd = hypot(cdx, cdy) || 1
        if (cn.magnet) {
          cn.vx = (cdx / cd) * 640; cn.vy = (cdy / cd) * 640
        } else if (cd < pickR) {
          cn.vx = (cdx / cd) * 420; cn.vy = (cdy / cd) * 420
        } else {
          cn.vx *= Math.pow(0.06, dt); cn.vy *= Math.pow(0.06, dt)
        }
        cn.x = clamp(cn.x + cn.vx * dt, PLAY_MIN_X + 12, PLAY_MAX_X - 12)
        cn.y = clamp(cn.y + cn.vy * dt, PLAY_MIN_Y + 12, PLAY_MAX_Y - 12)
        if (cd < player.r + 14) {
          gold += cn.val; goldGained = true; audio.coin()
          goldCoins.splice(ci, 1)
        }
      }
      if (goldGained) updateGoldHud()

      /* 特殊掉落物：全图磁铁 & 血包 */
      for (var ki = pickups.length - 1; ki >= 0; ki--) {
        var pk = pickups[ki]; pk.life -= dt
        if (pk.life <= 0) { pickups.splice(ki, 1); continue }
        if (hypot(player.x - pk.x, player.y - pk.y) < player.r + 22) {
          if (pk.type === 'magnet') {
            triggerGlobalMagnet()
          } else if (pk.type === 'heart') {
            if (player.hp < player.maxHp) {
              player.hp = Math.min(player.maxHp, player.hp + 24); renderVitals()
              floatTexts.push({ x: pk.x, y: pk.y - 12, text: '+24 HP', color: '#ff9ec0', life: 0.9, maxLife: 0.9 })
            } else {
              addScore(90, pk.x, pk.y, '满血 +90')
            }
            audio.heal()
          }
          spawnSparks(pk.x, pk.y, pk.type === 'magnet' ? '#7cf2ec' : '#ff9ec0', 8)
          pickups.splice(ki, 1)
        }
      }

      /* 安全帧边界统一处理过关触发（彻底避免在遍历敌人/弹道中途清空数组！） */
      if (pendingStageClear && stagePhase === 'combat') {
        pendingStageClear = false
        triggerStageClear()
      }

      if (pendingLevelUps > 0 && state === 'playing' && stagePhase === 'combat') {
        pendingLevelUps--
        openDraft()
        updateSkillOrbs(); updateTimerHud()
        return
      }

      /* 视觉特效生命周期更新与数组硬限流 */
      if (blasts.length > 28) blasts.splice(0, blasts.length - 28)
      if (bolts.length > 20) bolts.splice(0, bolts.length - 20)
      for (var si = slashes.length - 1; si >= 0; si--) { slashes[si].life -= dt; if (slashes[si].life <= 0) slashes.splice(si, 1) }
      for (var bi = blasts.length - 1; bi >= 0; bi--) { blasts[bi].life -= dt; if (blasts[bi].life <= 0) blasts.splice(bi, 1) }
      for (var lbi2 = bolts.length - 1; lbi2 >= 0; lbi2--) { bolts[lbi2].life -= dt; if (bolts[lbi2].life <= 0) bolts.splice(lbi2, 1) }
      for (var spi2 = soundPillars.length - 1; spi2 >= 0; spi2--) { soundPillars[spi2].life -= dt; if (soundPillars[spi2].life <= 0) soundPillars.splice(spi2, 1) }
      for (var csi = critScars.length - 1; csi >= 0; csi--) { critScars[csi].life -= dt; if (critScars[csi].life <= 0) critScars.splice(csi, 1) }
      for (var dci = decals.length - 1; dci >= 0; dci--) { decals[dci].life -= dt; if (decals[dci].life <= 0) decals.splice(dci, 1) }
      for (var gi = ghosts.length - 1; gi >= 0; gi--) { ghosts[gi].life -= dt; if (ghosts[gi].life <= 0) ghosts.splice(gi, 1) }
      for (var spi3 = sparks.length - 1; spi3 >= 0; spi3--) { var spk = sparks[spi3]; spk.x += spk.vx * dt; spk.y += spk.vy * dt; spk.vx *= 0.88; spk.vy *= 0.88; spk.life -= dt; if (spk.life <= 0) sparks.splice(spi3, 1) }
      for (var ti = particles.length - 1; ti >= 0; ti--) { var pt = particles[ti]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.93; pt.vy *= 0.93; pt.life -= dt; if (pt.life <= 0) particles.splice(ti, 1) }
      for (var fi2 = floatTexts.length - 1; fi2 >= 0; fi2--) { floatTexts[fi2].y -= 28 * dt; floatTexts[fi2].life -= dt; if (floatTexts[fi2].life <= 0) floatTexts.splice(fi2, 1) }

      updateSkillOrbs()
      updateTimerHud()
    }

    /* =====================================================================
       渲染管线：全屏场景 + 显眼大武器实体 + 高对比特效 + 中央商店实体
       ===================================================================== */
    function drawArena() {
      var sc = getScene(stageNum), id = sc.id, hue = getStageHue(stageNum)

      if (id === 'courtyard') {
        var bg1 = ctx.createRadialGradient(CENTER_X, CENTER_Y, 80, CENTER_X, CENTER_Y, 1250)
        bg1.addColorStop(0, '#121d3a'); bg1.addColorStop(1, '#070b19')
        ctx.fillStyle = bg1; ctx.fillRect(0, 0, WORLD_W, WORLD_H)
      } else if (id === 'cathedral') {
        var bg2 = ctx.createLinearGradient(0, 0, 0, WORLD_H)
        bg2.addColorStop(0, '#1a102b'); bg2.addColorStop(0.5, '#110b20'); bg2.addColorStop(1, '#080512')
        ctx.fillStyle = bg2; ctx.fillRect(0, 0, WORLD_W, WORLD_H)
      } else if (id === 'rooftop') {
        var bg3 = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H)
        bg3.addColorStop(0, '#171128'); bg3.addColorStop(0.55, '#101426'); bg3.addColorStop(1, '#1a1126')
        ctx.fillStyle = bg3; ctx.fillRect(0, 0, WORLD_W, WORLD_H)
      } else if (id === 'opera') {
        var bg4 = ctx.createRadialGradient(CENTER_X, PLAY_MIN_Y + 120, 60, CENTER_X, CENTER_Y, 1200)
        bg4.addColorStop(0, '#2a0f20'); bg4.addColorStop(0.6, '#170914'); bg4.addColorStop(1, '#0a0409')
        ctx.fillStyle = bg4; ctx.fillRect(0, 0, WORLD_W, WORLD_H)
      } else {
        var bg5 = ctx.createRadialGradient(CENTER_X, CENTER_Y, 60, CENTER_X, CENTER_Y, 1240)
        bg5.addColorStop(0, '#0e1e42'); bg5.addColorStop(0.55, '#071128'); bg5.addColorStop(1, '#040814')
        ctx.fillStyle = bg5; ctx.fillRect(0, 0, WORLD_W, WORLD_H)
      }

      /* 每关微调霓虹网格线 */
      ctx.strokeStyle = hue.grid; ctx.lineWidth = 1
      var gx0 = Math.floor(camX / 56) * 56, gx1 = camX + visW + 56
      var gy0 = Math.floor(camY / 56) * 56, gy1 = camY + visH + 56
      for (var gx = gx0; gx <= gx1; gx += 56) { ctx.beginPath(); ctx.moveTo(gx, gy0); ctx.lineTo(gx, gy1); ctx.stroke() }
      for (var gy = gy0; gy <= gy1; gy += 56) { ctx.beginPath(); ctx.moveTo(gx0, gy); ctx.lineTo(gx1, gy); ctx.stroke() }

      /* 中央星盘法阵（与关底中央商店呼应） */
      ctx.save(); ctx.translate(CENTER_X, CENTER_Y)
      ctx.strokeStyle = 'rgba(' + hue.glow + ', 0.16)'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(0, 0, 210, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.stroke()
      for (var c1 = 0; c1 < 12; c1++) {
        var a1 = (Math.PI * 2 * c1) / 12
        ctx.beginPath(); ctx.moveTo(Math.cos(a1) * 120, Math.sin(a1) * 120); ctx.lineTo(Math.cos(a1) * 210, Math.sin(a1) * 210); ctx.stroke()
      }
      ctx.restore()

      if (id === 'rooftop') {
        for (var ri = 0; ri < rainRipples.length; ri++) {
          var rrp = rainRipples[ri], t = (elapsed + rrp.phase) % 2.2
          if (t < 1.1) {
            var rf = t / 1.1
            ctx.strokeStyle = 'rgba(210, 228, 255, ' + ((1 - rf) * 0.25).toFixed(3) + ')'
            ctx.lineWidth = 1.2
            ctx.beginPath(); ctx.ellipse(rrp.x, rrp.y, 4 + rf * 24, 2 + rf * 12, 0, 0, Math.PI * 2); ctx.stroke()
          }
        }
      } else if (id === 'astral') {
        for (var s1 = 0; s1 < astralStars.length; s1++) {
          var stA = astralStars[s1]
          ctx.fillStyle = 'rgba(220, 238, 255, ' + (0.28 + 0.25 * Math.sin(elapsed * 2 + stA.p)).toFixed(2) + ')'
          ctx.beginPath(); ctx.arc(stA.x, stA.y, stA.r, 0, Math.PI * 2); ctx.fill()
        }
      }

      /* 地面焦痕与星阵 */
      for (var dc = 0; dc < decals.length; dc++) {
        var d = decals[dc], da = Math.max(0, d.life / d.maxLife)
        ctx.save(); ctx.translate(d.x, d.y); ctx.globalAlpha = da * 0.34; ctx.strokeStyle = d.color; ctx.lineWidth = 1.6
        ctx.beginPath(); ctx.arc(0, 0, d.r, 0, Math.PI * 2); ctx.stroke()
        if (d.rune) { ctx.rotate(d.rot); ctx.strokeRect(-d.r * 0.52, -d.r * 0.52, d.r * 1.04, d.r * 1.04) }
        ctx.restore()
      }

      /* 混响音浪力场（常驻脚下光环，随等级明显放大） */
      var revLv = relicLv('reverb_pedal')
      if (revLv > 0 && player && stagePhase === 'combat') {
        var revR = (96 * weaponSizeScale(revLv)) * getStats().reachMul
        ctx.save(); ctx.translate(player.x, player.y)
        var rg = ctx.createRadialGradient(0, 0, 12, 0, 0, revR)
        rg.addColorStop(0, 'rgba(177, 122, 255, 0.05)')
        rg.addColorStop(0.82, revLv >= 5 ? 'rgba(224, 160, 255, 0.22)' : 'rgba(177, 122, 255, 0.16)')
        rg.addColorStop(1, 'rgba(177, 122, 255, 0)')
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, revR, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = revLv >= 5 ? 'rgba(255, 224, 255, 0.72)' : 'rgba(196, 138, 255, 0.55)'
        ctx.lineWidth = revLv >= 5 ? 3 : 2
        ctx.beginPath(); ctx.arc(0, 0, revR, 0, Math.PI * 2); ctx.stroke()
        if (revLv >= 5) {
          ctx.setLineDash([12, 8]); ctx.rotate(elapsed * 1.6)
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'; ctx.lineWidth = 1.6
          ctx.beginPath(); ctx.arc(0, 0, revR * 0.76, 0, Math.PI * 2); ctx.stroke()
        }
        ctx.restore()
      }

      /* LIVE 聚光灯阵地面光域 */
      for (var sli = 0; sli < spotlights.length; sli++) {
        var sl = spotlights[sli]
        ctx.save(); ctx.translate(sl.x, sl.y)
        var sg = ctx.createRadialGradient(0, 0, 8, 0, 0, sl.r)
        sg.addColorStop(0, sl.evolved ? 'rgba(255, 232, 168, 0.36)' : 'rgba(255, 150, 208, 0.3)')
        sg.addColorStop(1, 'rgba(255, 150, 208, 0)')
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, sl.r, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = sl.evolved ? '#ffe28a' : '#ff96d0'; ctx.lineWidth = 2.6
        ctx.beginPath(); ctx.arc(0, 0, sl.r, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2
        ctx.beginPath(); ctx.arc(0, 0, sl.r * 0.85, 0, Math.PI * 2); ctx.stroke()
        ctx.restore()
      }

      /* 祥子黑白钢琴键法阵预警 */
      for (var pzi = 0; pzi < pianoZones.length; pzi++) {
        var pz = pianoZones[pzi], ratio = 1 - pz.timer / pz.maxTimer
        ctx.save(); ctx.translate(pz.x, pz.y)
        ctx.fillStyle = 'rgba(142, 197, 255, ' + (0.14 + ratio * 0.25).toFixed(2) + ')'
        ctx.beginPath(); ctx.arc(0, 0, pz.r, 0, Math.PI * 2); ctx.fill()
        // 外圈黑白琴键环
        for (var pk = 0; pk < 12; pk++) {
          var pa = (Math.PI * 2 * pk) / 12 + elapsed * 2
          ctx.save(); ctx.rotate(pa)
          ctx.fillStyle = pk % 2 === 0 ? '#ffffff' : '#101830'
          ctx.strokeStyle = '#8ec5ff'; ctx.lineWidth = 1
          ctx.fillRect(pz.r - 14, -5, 14, 10); ctx.strokeRect(pz.r - 14, -5, 14, 10)
          ctx.restore()
        }
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4
        ctx.beginPath(); ctx.arc(0, 0, pz.r * ratio, 0, Math.PI * 2); ctx.stroke()
        ctx.restore()
      }

      /* 角色地图限制线外侧暗影雾层 + 霓虹边界光晕 */
      ctx.fillStyle = 'rgba(3, 5, 14, 0.54)'
      ctx.fillRect(0, 0, WORLD_W, PLAY_MIN_Y)
      ctx.fillRect(0, PLAY_MAX_Y, WORLD_W, WORLD_H - PLAY_MAX_Y)
      ctx.fillRect(0, PLAY_MIN_Y, PLAY_MIN_X, PLAY_H)
      ctx.fillRect(PLAY_MAX_X, PLAY_MIN_Y, WORLD_W - PLAY_MAX_X, PLAY_H)

      ctx.save()
      ctx.strokeStyle = 'rgba(' + hue.glow + ', 0.28)'; ctx.lineWidth = 9
      ctx.strokeRect(PLAY_MIN_X, PLAY_MIN_Y, PLAY_W, PLAY_H)
      ctx.strokeStyle = hue.edge; ctx.lineWidth = 3
      ctx.strokeRect(PLAY_MIN_X, PLAY_MIN_Y, PLAY_W, PLAY_H)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)'; ctx.lineWidth = 1.4; ctx.setLineDash([14, 10])
      ctx.strokeRect(PLAY_MIN_X - 7, PLAY_MIN_Y - 7, PLAY_W + 14, PLAY_H + 14)
      ctx.restore()

      /* 场景立柱 */
      for (var i = 0; i < pillars.length; i++) {
        var p = pillars[i]
        ctx.fillStyle = 'rgba(4, 6, 14, 0.56)'; ctx.fillRect(p.x + 6, p.y + 8, p.w, p.h)
        ctx.fillStyle = '#1b2644'; ctx.fillRect(p.x, p.y, p.w, p.h)
        ctx.fillStyle = '#25345c'; ctx.fillRect(p.x + 4, p.y + 4, p.w - 8, p.h - 12)
        ctx.strokeStyle = hue.edge; ctx.lineWidth = 1.6; ctx.strokeRect(p.x, p.y, p.w, p.h)
      }

      /* 敌方地面攻击预警（无 shadowBlur 双层高对比亮红/品红 + 纯白内芯） */
      for (var hi = 0; hi < hazards.length; hi++) {
        var hz = hazards[hi], hRatio = 1 - hz.timer / hz.maxTimer
        ctx.save()
        ctx.fillStyle = 'rgba(255, 23, 85, ' + (0.15 + hRatio * 0.28).toFixed(2) + ')'
        ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = 'rgba(255, 23, 85, 0.38)'; ctx.lineWidth = 8
        ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = '#ff2a85'; ctx.lineWidth = 3
        ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6
        ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r * hRatio, 0, Math.PI * 2); ctx.stroke()
        ctx.restore()
      }
    }

    /* 绘制地图中央天降「星音器材店」实体摊位 */
    function drawShopEntity() {
      if (!shopEntity) return
      var sx = shopEntity.x, sy = shopEntity.y
      ctx.save()
      // 降临光柱
      if (!shopEntity.landed || shopEntity.beamLife > 0) {
        var ba = shopEntity.landed ? (shopEntity.beamLife / 0.9) : 1
        var bg = ctx.createLinearGradient(sx - 56, sy - 600, sx + 56, sy)
        bg.addColorStop(0, 'rgba(255, 228, 148, 0)')
        bg.addColorStop(0.5, 'rgba(255, 232, 168, ' + (0.48 * ba).toFixed(2) + ')')
        bg.addColorStop(1, 'rgba(255, 160, 210, 0)')
        ctx.fillStyle = bg
        ctx.fillRect(sx - 58, sy - 640, 116, 660)
      }
      // 外围高亮交互光圈
      var pulse = 78 + Math.sin(elapsed * 5) * 4
      ctx.save(); ctx.translate(sx, sy)
      var rg = ctx.createRadialGradient(0, 0, 24, 0, 0, pulse + 18)
      rg.addColorStop(0, 'rgba(255, 226, 138, 0.24)')
      rg.addColorStop(0.75, 'rgba(246, 164, 190, 0.18)')
      rg.addColorStop(1, 'rgba(246, 164, 190, 0)')
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, pulse + 18, 0, Math.PI * 2); ctx.fill()
      ctx.shadowColor = '#ffe28a'; ctx.shadowBlur = 16
      ctx.strokeStyle = '#ffe28a'; ctx.lineWidth = 3.2
      ctx.beginPath(); ctx.arc(0, 0, pulse, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.setLineDash([10, 8])
      ctx.rotate(elapsed * 0.9)
      ctx.beginPath(); ctx.arc(0, 0, pulse - 9, 0, Math.PI * 2); ctx.stroke()
      ctx.restore()

      // 摊位本体（带下落弹跳缩放）
      ctx.save()
      ctx.translate(sx, sy + shopEntity.dropY)
      ctx.scale(2 - shopEntity.bounceScaleY, shopEntity.bounceScaleY)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.beginPath(); ctx.ellipse(0, 22, 42, 14, 0, 0, Math.PI * 2); ctx.fill()
      // 柜台底座
      ctx.fillStyle = '#1b2242'; ctx.strokeStyle = '#ffe28a'; ctx.lineWidth = 2.4
      ctx.fillRect(-34, -6, 68, 28); ctx.strokeRect(-34, -6, 68, 28)
      // 荧光灯带柜台装饰
      ctx.fillStyle = '#f6a4be'; ctx.fillRect(-28, 2, 56, 5)
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-26, 3.5, 52, 2)
      // 霓虹星光遮阳棚
      ctx.fillStyle = '#2d1c4c'; ctx.strokeStyle = '#f6a4be'; ctx.lineWidth = 2.4
      ctx.beginPath(); ctx.moveTo(-44, -6); ctx.lineTo(-34, -30); ctx.lineTo(34, -30); ctx.lineTo(44, -6); ctx.closePath(); ctx.fill(); ctx.stroke()
      // 条纹与灯牌
      for (var st = -26; st <= 26; st += 16) {
        ctx.fillStyle = 'rgba(255, 226, 138, 0.45)'; ctx.fillRect(st - 4, -28, 8, 20)
      }
      ctx.shadowColor = '#ffe28a'; ctx.shadowBlur = 12
      ctx.fillStyle = '#fff8dc'; ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center'
      ctx.fillText('★ 星音器材店 ★', 0, -38)
      ctx.shadowBlur = 0
      ctx.fillStyle = '#ffe89c'; ctx.font = '700 11px sans-serif'
      ctx.fillText('走入光圈打开', 0, 38)
      ctx.restore()
      ctx.restore()
    }

    /* =====================================================================
       三位角色显眼大武器渲染（角色身高 1.5~2 倍 + 高亮白芯 + 饱和外发光 + 动态残影）
       ===================================================================== */
    function drawAnonGreatsword(x, y, ang, scaleMul, alphaMul) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(ang)
      ctx.scale(scaleMul, scaleMul)
      if (alphaMul < 1) ctx.globalAlpha = alphaMul
      // 剑身总长 ~68px（人物约 36px，1.9倍！）
      ctx.shadowColor = '#ff3898'; ctx.shadowBlur = 18
      // 外层高饱和霓虹粉能量刃
      ctx.fillStyle = '#ff4fa3'
      ctx.beginPath()
      ctx.moveTo(10, -7.5)
      ctx.lineTo(54, -9.5)
      ctx.lineTo(72, 0)
      ctx.lineTo(54, 9.5)
      ctx.lineTo(10, 7.5)
      ctx.closePath(); ctx.fill()
      // 剑刃外发光宽描边
      ctx.strokeStyle = '#ff98ca'; ctx.lineWidth = 3
      ctx.stroke()
      // 纯白高亮内芯
      ctx.shadowBlur = 6
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.moveTo(14, -3.5)
      ctx.lineTo(52, -4.5)
      ctx.lineTo(66, 0)
      ctx.lineTo(52, 4.5)
      ctx.lineTo(14, 3.5)
      ctx.closePath(); ctx.fill()
      // 十字星护手与剑柄
      ctx.shadowBlur = 10
      ctx.fillStyle = '#ffe28a'
      ctx.fillRect(6, -15, 6, 30)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(7.5, -12, 3, 24)
      ctx.fillStyle = '#26183a'
      ctx.fillRect(-10, -3.2, 16, 6.4)
      ctx.fillStyle = '#ff6ab4'
      ctx.beginPath(); ctx.arc(-11, 0, 4.5, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
    }

    function drawMutsumiLongbow(x, y, aim, drawAmt, recoil, auraTimer, giantScale) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(aim)
      var sc = giantScale ? 2.0 : 1.0
      ctx.scale(sc, sc)
      ctx.translate(18, 0)

      if (auraTimer > 0 || giantScale) {
        ctx.save()
        ctx.strokeStyle = '#8effc4'; ctx.shadowColor = '#3bff96'; ctx.shadowBlur = 18
        ctx.lineWidth = 3; ctx.globalAlpha = giantScale ? 0.8 : (auraTimer / 0.38)
        ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke()
        ctx.restore()
      }

      var pull = drawAmt * 16
      var vib = recoil > 0 ? Math.sin(elapsed * 85) * 4.5 * (recoil / 0.2) : 0
      // 弓弦（高对比白+绿）
      ctx.strokeStyle = '#8cffc2'; ctx.lineWidth = 2.6; ctx.shadowColor = '#3bff96'; ctx.shadowBlur = 10
      ctx.beginPath()
      ctx.moveTo(-4, -31)
      ctx.lineTo(-4 - pull + vib, 0)
      ctx.lineTo(-4, 31)
      ctx.stroke()
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2
      ctx.stroke()

      // 翡翠大弓臂（总高 64px ≈ 1.8倍角色身高）
      ctx.shadowColor = '#28ff88'; ctx.shadowBlur = 16
      ctx.strokeStyle = '#36f58d'; ctx.lineWidth = 7.5; ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-4, -32)
      ctx.quadraticCurveTo(18, -16, 15, 0)
      ctx.quadraticCurveTo(18, 16, -4, 32)
      ctx.stroke()
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6
      ctx.stroke()

      // 拉弓聚能翡翠光矢
      if (drawAmt > 0.08 || giantScale) {
        ctx.shadowColor = '#3bff96'; ctx.shadowBlur = 14
        ctx.strokeStyle = '#48ff9c'; ctx.lineWidth = 5
        ctx.beginPath(); ctx.moveTo(-4 - pull, 0); ctx.lineTo(26 - pull * 0.4, 0); ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2
        ctx.stroke()
        ctx.fillStyle = '#ffffff'
        ctx.beginPath(); ctx.arc(26 - pull * 0.4, 0, 3.5 + drawAmt * 2.5, 0, Math.PI * 2); ctx.fill()
      }
      ctx.restore()
    }

    function drawSakikoScepterAndKeys(x, y, aim, staffLift, orbitAng, ultTimer) {
      // 1. 身周缓慢旋转的半透明发光黑白琴键环
      var ringR = ultTimer > 0 ? 58 + Math.sin(elapsed * 12) * 8 : 35
      ctx.save(); ctx.translate(x, y)
      ctx.strokeStyle = 'rgba(142, 197, 255, 0.32)'; ctx.lineWidth = 1.4
      ctx.beginPath(); ctx.arc(0, 0, ringR, 0, Math.PI * 2); ctx.stroke()
      for (var k = 0; k < 8; k++) {
        var ka = orbitAng + (Math.PI * 2 * k) / 8
        var kx = Math.cos(ka) * ringR, ky = Math.sin(ka) * ringR
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(ka + Math.PI * 0.5)
        ctx.shadowColor = '#66b8ff'; ctx.shadowBlur = 10
        ctx.fillStyle = k % 2 === 0 ? 'rgba(244, 250, 255, 0.92)' : 'rgba(20, 32, 68, 0.92)'
        ctx.strokeStyle = '#8ec5ff'; ctx.lineWidth = 1.4
        ctx.fillRect(-4.5, -7, 9, 14); ctx.strokeRect(-4.5, -7, 9, 14)
        ctx.restore()
      }
      ctx.restore()

      // 2. 银白冰蓝新月权杖（总长 ~68px ≈ 1.9倍人物身高，施法时高举挥动）
      ctx.save()
      ctx.translate(x, y)
      var liftRatio = staffLift > 0 ? Math.sin((staffLift / 0.28) * Math.PI) : 0
      var sAng = ultTimer > 0 ? (elapsed * 9) : (-Math.PI * 0.5 + Math.cos(aim) * 0.35 + liftRatio * 0.45 * (Math.cos(aim) >= 0 ? 1 : -1))
      ctx.translate(16 * (Math.cos(aim) >= 0 ? 1 : -1), -6 - liftRatio * 14)
      ctx.rotate(sAng)
      ctx.shadowColor = '#4ca6ff'; ctx.shadowBlur = 16
      // 权杖修长银蓝杖身
      ctx.strokeStyle = '#74beff'; ctx.lineWidth = 6; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(36, 0); ctx.stroke()
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4
      ctx.stroke()
      // 顶端新月刃与发光晶核
      ctx.fillStyle = '#8ec5ff'
      ctx.beginPath(); ctx.arc(42, 0, 14, Math.PI * 0.35, Math.PI * 1.65, false)
      ctx.arc(46, 0, 10.5, Math.PI * 1.6, Math.PI * 0.4, true); ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath(); ctx.arc(42, 0, 5.2 + liftRatio * 3.5, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
    }

    function drawChibiHero(charId, x, y, facing, walkPhase, hurtTimer, alpha, hasShield, ultReady) {
      var ch = CHARS[charId] || CHARS.anon
      ctx.save(); ctx.translate(x, y)
      if (alpha < 1) ctx.globalAlpha = alpha
      if (ultReady) {
        ctx.save(); ctx.rotate(elapsed * 2.2); ctx.strokeStyle = 'rgba(255, 230, 140, 0.92)'; ctx.lineWidth = 2.4; ctx.setLineDash([10, 6])
        ctx.beginPath(); ctx.arc(0, 6, 29 + Math.sin(elapsed * 7) * 2, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
      }
      if (hasShield) {
        ctx.save(); ctx.shadowColor = '#8ec5ff'; ctx.shadowBlur = 12
        ctx.strokeStyle = 'rgba(156, 212, 255, 0.85)'; ctx.lineWidth = 2.4
        ctx.beginPath(); ctx.arc(0, -2, 24 + Math.sin(elapsed * 5) * 1.5, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
      }
      var bob = Math.sin(walkPhase) * 2.2, step = Math.sin(walkPhase) * 4
      ctx.fillStyle = 'rgba(3, 6, 16, 0.5)'; ctx.beginPath(); ctx.ellipse(0, 16, 13, 5.5, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#222b45'; ctx.fillRect(-6, 9 + step * 0.4, 4.5, 7); ctx.fillRect(1.5, 9 - step * 0.4, 4.5, 7)
      if (charId === 'sakiko') { ctx.fillStyle = ch.hairBack; ctx.beginPath(); ctx.ellipse(0, 2 + bob * 0.3, 14, 15, 0, 0, Math.PI * 2); ctx.fill() }
      ctx.fillStyle = ch.outfit; ctx.beginPath(); ctx.moveTo(-10, 1); ctx.lineTo(10, 1); ctx.lineTo(12, 11 + bob * 0.3); ctx.lineTo(-12, 11 + bob * 0.3); ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#f4f6ff'; ctx.beginPath(); ctx.moveTo(-7, 1); ctx.lineTo(7, 1); ctx.lineTo(0, 7); ctx.closePath(); ctx.fill()
      ctx.fillStyle = ch.accent; ctx.beginPath(); ctx.arc(0, 5.5, 2.7, 0, Math.PI * 2); ctx.fill()

      ctx.save(); ctx.translate(0, -10 + bob * 0.5)
      ctx.fillStyle = ch.hairBack; ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ffe5d9'; ctx.beginPath(); ctx.arc(0, 2, 11.2, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(246, 148, 178, 0.36)'; ctx.beginPath(); ctx.ellipse(-5.5, 4.8, 2.5, 1.3, 0, 0, Math.PI * 2); ctx.ellipse(5.5, 4.8, 2.5, 1.3, 0, 0, Math.PI * 2); ctx.fill()
      var blink = (elapsed % 3.6) > 3.46
      if (hurtTimer > 0) {
        ctx.strokeStyle = '#3b2434'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(-6, 1); ctx.lineTo(-3, 3); ctx.lineTo(-6, 5); ctx.moveTo(6, 1); ctx.lineTo(3, 3); ctx.lineTo(6, 5); ctx.stroke()
      } else if (blink) {
        ctx.strokeStyle = '#3b2434'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(-2.5, 3); ctx.moveTo(2.5, 3); ctx.lineTo(6, 3); ctx.stroke()
      } else {
        ctx.fillStyle = ch.eyeColor; ctx.beginPath(); ctx.ellipse(-4.2, 2.4, 2.1, 2.7, 0, 0, Math.PI * 2); ctx.ellipse(4.2, 2.4, 2.1, 2.7, 0, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-4.7, 1.4, 0.9, 0, Math.PI * 2); ctx.arc(3.7, 1.4, 0.9, 0, Math.PI * 2); ctx.fill()
      }
      ctx.fillStyle = ch.hairMain
      ctx.beginPath(); ctx.arc(0, -1.5, 13.6, Math.PI * 0.92, Math.PI * 2.08); ctx.lineTo(13, 5); ctx.quadraticCurveTo(9, 1, 7, -2); ctx.lineTo(3, 1.5); ctx.lineTo(0, -2.5); ctx.lineTo(-3.5, 1.5); ctx.lineTo(-7.5, -2); ctx.quadraticCurveTo(-9.5, 1.5, -13, 5); ctx.closePath(); ctx.fill()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -3, 9.5, Math.PI * 1.18, Math.PI * 1.78); ctx.stroke()
      if (charId === 'anon') { ctx.strokeStyle = '#f8e2a8'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(6.5 * facing, -5.5); ctx.lineTo(10.5 * facing, -3.5); ctx.stroke() }
      else if (charId === 'sakiko') { ctx.fillStyle = '#203266'; ctx.beginPath(); ctx.arc(-11, -3, 3.2, 0, Math.PI * 2); ctx.arc(11, -3, 3.2, 0, Math.PI * 2); ctx.fill() }
      ctx.restore(); ctx.restore()
    }

    function drawPlayerAndWeapon() {
      if (!player) return
      var blinkInv = player.invuln > 0 && Math.floor(elapsed * 22) % 2 === 0

      // 爱音大剑动态残影拖尾（0.22s）
      if (player.charId === 'anon' && player.weaponTrail.length > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'
        for (var wt = 0; wt < player.weaponTrail.length; wt++) {
          var tr = player.weaponTrail[wt], a = (tr.life / tr.maxLife) * 0.45
          drawAnonGreatsword(tr.x, tr.y, tr.ang, tr.scale, a)
        }
        ctx.restore()
      }

      drawChibiHero(player.charId, player.x, player.y, player.facing, player.walkPhase, player.hurtTimer, blinkInv ? 0.42 : 1, player.shield > 0, player.energy >= 100)

      // 常驻大尺寸武器实体绘制
      if (player.charId === 'anon') {
        var swordScale = player.ultSpinTimer > 0 ? 2.5 : 1.0
        var swordAng
        if (player.ultSpinTimer > 0) {
          swordAng = player.aim
        } else if (player.weaponTimer > 0) {
          var t = 1 - player.weaponTimer / Math.max(0.01, player.weaponDur)
          swordAng = player.weaponFrom + (player.weaponTo - player.weaponFrom) * t
        } else {
          // 常驻侧身微悬停
          swordAng = player.aim - 0.65 * player.facing + Math.sin(elapsed * 3.5) * 0.08
        }
        drawAnonGreatsword(player.x, player.y, swordAng, swordScale, 1)
      } else if (player.charId === 'mutsumi') {
        drawMutsumiLongbow(player.x, player.y, player.aim, player.bowDraw, player.bowRecoil, player.bowAura, player.mutsumiUltBowTimer > 0)
      } else {
        drawSakikoScepterAndKeys(player.x, player.y, player.aim, player.staffLift, player.pianoOrbitAng, player.sakikoUltTimer)
      }
    }

    function drawAutonomousWeaponEntities() {
      if (!player) return

      /* 1. 星形吉他拨片环绕体（随等级每级放大 24%，无 shadowBlur 用双层半透明外晕） */
      var pickLv = relicLv('pick_star')
      if (pickLv > 0) {
        var pScale = weaponSizeScale(pickLv)
        var pCount = pickLv >= 5 ? 6 : (1 + pickLv)
        var pRad = 56 + pickLv * 9, pSpd = 3.6 + pickLv * 0.48, pSz = 11 * pScale
        if (pickLv >= 4) {
          ctx.save(); ctx.translate(player.x, player.y)
          ctx.strokeStyle = pickLv >= 5 ? 'rgba(255, 132, 206, 0.34)' : 'rgba(255, 224, 125, 0.22)'
          ctx.lineWidth = pickLv >= 5 ? 7 : 4
          ctx.beginPath(); ctx.arc(0, 0, pRad, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
        }
        for (var i = 0; i < pCount; i++) {
          var ang = elapsed * pSpd + (Math.PI * 2 * i) / pCount
          var ox = player.x + Math.cos(ang) * pRad, oy = player.y + Math.sin(ang) * pRad
          ctx.save(); ctx.translate(ox, oy); ctx.rotate(elapsed * 10 + i)
          ctx.fillStyle = pickLv >= 5 ? 'rgba(255, 122, 198, 0.3)' : 'rgba(255, 224, 125, 0.28)'
          ctx.beginPath(); ctx.arc(0, 0, pSz * 1.25, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = pickLv >= 5 ? '#ff94ce' : '#ffe07d'
          ctx.beginPath()
          for (var k = 0; k < 10; k++) {
            var r = k % 2 === 0 ? pSz : pSz * 0.46, a = (Math.PI * k) / 5
            if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
          }
          ctx.closePath(); ctx.fill()
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, pSz * 0.36, 0, Math.PI * 2); ctx.fill()
          ctx.restore()
        }
      }

      /* 2. 春日影黑胶唱片环绕体（大幅视觉放大 + 动感旋转金尾环） */
      var vinLv = relicLv('haruhikage_score')
      if (vinLv > 0) {
        var vScale = weaponSizeScale(vinLv)
        var vCount = vinLv >= 5 ? 4 : (vinLv >= 4 ? 3 : vinLv >= 2 ? 2 : 1)
        var vRad = 104 + vinLv * 11, vSpd = -(2.45 + vinLv * 0.34), vSz = 17.5 * vScale
        ctx.save(); ctx.translate(player.x, player.y)
        ctx.strokeStyle = vinLv >= 5 ? 'rgba(255, 214, 118, 0.32)' : 'rgba(255, 203, 107, 0.16)'
        ctx.lineWidth = vinLv >= 5 ? 8 : 4
        ctx.beginPath(); ctx.arc(0, 0, vRad, 0, Math.PI * 2); ctx.stroke(); ctx.restore()

        for (var vi = 0; vi < vCount; vi++) {
          var vang = elapsed * vSpd + (Math.PI * 2 * vi) / vCount
          var vx = player.x + Math.cos(vang) * vRad, vy = player.y + Math.sin(vang) * vRad
          // 旋转音浪尾迹弧
          ctx.save(); ctx.translate(player.x, player.y)
          ctx.strokeStyle = vinLv >= 5 ? 'rgba(255, 160, 216, 0.45)' : 'rgba(255, 203, 107, 0.34)'
          ctx.lineWidth = vSz * 0.55; ctx.lineCap = 'round'
          ctx.beginPath(); ctx.arc(0, 0, vRad, vang, vang + 0.42); ctx.stroke(); ctx.restore()

          ctx.save(); ctx.translate(vx, vy); ctx.rotate(elapsed * 9)
          ctx.fillStyle = vinLv >= 5 ? 'rgba(255, 216, 128, 0.28)' : 'rgba(255, 203, 107, 0.22)'
          ctx.beginPath(); ctx.arc(0, 0, vSz * 1.24, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#181426'; ctx.strokeStyle = vinLv >= 5 ? '#fff2b2' : '#ffcb6b'; ctx.lineWidth = 3.4
          ctx.beginPath(); ctx.arc(0, 0, vSz, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)'; ctx.lineWidth = 1.6
          ctx.beginPath(); ctx.arc(0, 0, vSz * 0.68, 0, Math.PI * 1.25); ctx.stroke()
          ctx.fillStyle = vinLv >= 5 ? '#ff7ac6' : '#ffe28a'
          ctx.beginPath(); ctx.arc(0, 0, vSz * 0.34, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, Math.max(2.4, vSz * 0.14), 0, Math.PI * 2); ctx.fill()
          ctx.restore()
        }
      }

      /* 3. LIVE 悬浮音箱僚机（随等级放大体积） */
      var ampLv = relicLv('amp_turret')
      if (ampLv > 0) {
        var aScale = weaponSizeScale(ampLv)
        var drones = ampLv >= 5 ? 3 : (ampLv >= 3 ? 2 : 1)
        for (var d = 0; d < drones; d++) {
          var aOff = elapsed * 2.2 + (Math.PI * 2 * d) / drones
          var ax = player.x + Math.cos(aOff) * 44, ay = player.y + Math.sin(aOff) * 44
          ctx.save(); ctx.translate(ax, ay); ctx.scale(aScale * 0.88, aScale * 0.88)
          ctx.fillStyle = 'rgba(120, 212, 255, 0.26)'
          ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#162442'; ctx.strokeStyle = ampLv >= 5 ? '#ffffff' : '#78d4ff'; ctx.lineWidth = 2.2
          ctx.fillRect(-10, -8, 20, 16); ctx.strokeRect(-10, -8, 20, 16)
          ctx.fillStyle = '#78d4ff'; ctx.beginPath(); ctx.arc(0, 0, 4.8, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill()
          ctx.restore()
        }
      }
    }

    function drawEnemies() {
      for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i]
        if (e.x < camX - 60 || e.x > camX + visW + 60 || e.y < camY - 60 || e.y > camY + visH + 60) continue
        ctx.save(); ctx.translate(e.x, e.y)
        if (e.state === 'telegraph') {
          ctx.save()
          ctx.strokeStyle = 'rgba(255, 23, 85, 0.38)'; ctx.lineWidth = 9; ctx.setLineDash([10, 6])
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(e.aimAng) * 240, Math.sin(e.aimAng) * 240); ctx.stroke()
          ctx.strokeStyle = '#ff2a85'; ctx.lineWidth = 3.6; ctx.stroke()
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore()
        }
        ctx.fillStyle = 'rgba(3, 6, 16, 0.45)'; ctx.beginPath(); ctx.ellipse(0, e.r * 0.78, e.r * 0.85, e.r * 0.34, 0, 0, Math.PI * 2); ctx.fill()
        if (e.slowTimer > 0) { ctx.strokeStyle = 'rgba(116, 240, 216, 0.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, e.r + 4, 0, Math.PI * 2); ctx.stroke() }
        var hw = e.flash > 0

        if (e.type === 'slime' || e.type === 'mini') {
          var sq = 1 + Math.sin(elapsed * 6 + i) * 0.08; ctx.scale(sq, 2 - sq)
          ctx.fillStyle = hw ? '#ffffff' : (e.type === 'mini' ? '#8c69d4' : '#6f5ca8')
          ctx.beginPath(); ctx.arc(0, 0, e.r, Math.PI, 0); ctx.quadraticCurveTo(e.r, e.r * 0.85, 0, e.r * 0.85); ctx.quadraticCurveTo(-e.r, e.r * 0.85, -e.r, 0); ctx.fill()
          ctx.fillStyle = '#ff3a70'; ctx.beginPath(); ctx.arc(-4.2, -2, 2.2, 0, Math.PI * 2); ctx.arc(4.2, -2, 2.2, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'bat') {
          var flap = Math.sin(elapsed * 18 + i) * 6.5
          ctx.fillStyle = hw ? '#ffffff' : '#592356'
          ctx.beginPath()
          ctx.moveTo(0, -4); ctx.lineTo(-15, -7 + flap); ctx.lineTo(-10, 5 + flap * 0.4); ctx.lineTo(-4, 2)
          ctx.lineTo(0, 6); ctx.lineTo(4, 2); ctx.lineTo(10, 5 + flap * 0.4); ctx.lineTo(15, -7 + flap); ctx.closePath(); ctx.fill()
          ctx.strokeStyle = '#ff3a70'; ctx.lineWidth = 1.4; ctx.stroke()
          ctx.fillStyle = '#ffe596'; ctx.beginPath(); ctx.arc(-3, -1, 1.8, 0, Math.PI * 2); ctx.arc(3, -1, 1.8, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'goblin') {
          ctx.fillStyle = hw ? '#ffffff' : '#3a6b52'
          ctx.beginPath(); ctx.arc(0, 0, e.r * 0.88, 0, Math.PI * 2); ctx.fill()
          ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-18, -9); ctx.lineTo(-11, 2); ctx.closePath(); ctx.fill()
          ctx.beginPath(); ctx.moveTo(9, -4); ctx.lineTo(18, -9); ctx.lineTo(11, 2); ctx.closePath(); ctx.fill()
          ctx.strokeStyle = '#92f0a8'; ctx.lineWidth = 1.4; ctx.stroke()
          ctx.fillStyle = '#ff3a70'; ctx.beginPath(); ctx.arc(-4, -2, 2.1, 0, Math.PI * 2); ctx.arc(4, -2, 2.1, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'skeleton') {
          ctx.fillStyle = hw ? '#ffffff' : '#d6d4e6'
          ctx.beginPath(); ctx.arc(0, -2, e.r * 0.78, 0, Math.PI * 2); ctx.fill()
          ctx.fillRect(-6, 5, 12, 6)
          ctx.fillStyle = '#180c24'; ctx.beginPath(); ctx.arc(-4, -3, 2.6, 0, Math.PI * 2); ctx.arc(4, -3, 2.6, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#ff1755'; ctx.beginPath(); ctx.arc(-4, -3, 1.2, 0, Math.PI * 2); ctx.arc(4, -3, 1.2, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = '#ff2a85'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(10, 0, 9, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke()
        } else if (e.type === 'knight') {
          ctx.fillStyle = hw ? '#ffffff' : '#2a2442'; ctx.fillRect(-13, -13, 26, 26)
          ctx.strokeStyle = '#9aa8d8'; ctx.lineWidth = 2.2; ctx.strokeRect(-13, -13, 26, 26)
          ctx.fillStyle = '#ff1755'; ctx.fillRect(-6, -5, 4, 3); ctx.fillRect(2, -5, 4, 3)
          ctx.fillStyle = hw ? '#ffffff' : '#43214a'; ctx.strokeStyle = '#ff4d84'; ctx.lineWidth = 2
          ctx.beginPath(); ctx.moveTo(10, -11); ctx.lineTo(20, -7); ctx.lineTo(18, 9); ctx.lineTo(10, 12); ctx.closePath(); ctx.fill(); ctx.stroke()
        } else if (e.type === 'bomber') {
          var pulseB = 1 + Math.sin(elapsed * (e.fuse > 0 ? 28 : 9) + i) * 0.14; ctx.scale(pulseB, pulseB)
          ctx.fillStyle = hw ? '#ffffff' : (e.fuse > 0 ? '#ff6a3d' : '#b83228')
          ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 2.2; ctx.stroke()
          ctx.fillStyle = '#fff0a8'; ctx.beginPath(); ctx.arc(-4.2, -2, 2.4, 0, Math.PI * 2); ctx.arc(4.2, -2, 2.4, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'mage') {
          ctx.fillStyle = hw ? '#ffffff' : '#2a1647'
          ctx.beginPath(); ctx.moveTo(0, -e.r - 9); ctx.lineTo(e.r, e.r * 0.75); ctx.lineTo(-e.r, e.r * 0.75); ctx.closePath(); ctx.fill()
          ctx.strokeStyle = '#b97aff'; ctx.lineWidth = 2; ctx.stroke()
          ctx.fillStyle = '#ff2a85'; ctx.beginPath(); ctx.arc(0, 1, 5.2, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 1, 2.2, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'golem') {
          ctx.fillStyle = hw ? '#ffffff' : '#3a2e4d'; ctx.beginPath()
          for (var g8 = 0; g8 < 8; g8++) { var ga8 = (Math.PI * 2 * g8) / 8 + Math.PI / 8; if (g8 === 0) ctx.moveTo(Math.cos(ga8) * e.r, Math.sin(ga8) * e.r); else ctx.lineTo(Math.cos(ga8) * e.r, Math.sin(ga8) * e.r) }
          ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ff4d84'; ctx.lineWidth = 2.8; ctx.stroke()
          ctx.fillStyle = '#ff1755'; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'wisp') {
          ctx.translate(0, Math.sin(elapsed * 4.5 + i) * 3.5)
          ctx.fillStyle = hw ? '#ffffff' : '#6d397a'; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = '#ff2a85'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, e.r + 4, elapsed * 2, elapsed * 2 + Math.PI * 1.2); ctx.stroke()
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'splitter') {
          ctx.fillStyle = hw ? '#ffffff' : '#822b96'; ctx.beginPath()
          for (var s = 0; s < 6; s++) { var a = (Math.PI * 2 * s) / 6 + elapsed; if (s === 0) ctx.moveTo(Math.cos(a) * e.r, Math.sin(a) * e.r); else ctx.lineTo(Math.cos(a) * e.r, Math.sin(a) * e.r) }
          ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ff5c9e'; ctx.lineWidth = 2; ctx.stroke()
        } else if (e.type === 'turret') {
          ctx.fillStyle = hw ? '#ffffff' : '#2c1836'; ctx.fillRect(-e.r * 0.8, -e.r * 0.8, e.r * 1.6, e.r * 1.6)
          ctx.strokeStyle = '#ff1755'; ctx.lineWidth = 2.5; ctx.strokeRect(-e.r * 0.8, -e.r * 0.8, e.r * 1.6, e.r * 1.6)
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill()
        } else if (e.type === 'stalker') {
          ctx.fillStyle = hw ? '#ffffff' : '#3d1c45'; ctx.beginPath(); ctx.moveTo(0, -e.r - 4); ctx.lineTo(e.r, e.r * 0.7); ctx.lineTo(0, e.r * 0.35); ctx.lineTo(-e.r, e.r * 0.7); ctx.closePath(); ctx.fill()
          ctx.strokeStyle = '#ff2a85'; ctx.lineWidth = 2; ctx.stroke()
          ctx.fillStyle = '#ff5988'; ctx.beginPath(); ctx.arc(-4.2, -2, 2.1, 0, Math.PI * 2); ctx.arc(4.2, -2, 2.1, 0, Math.PI * 2); ctx.fill()
        } else {
          var isFinal = e.type === 'boss', aura = ctx.createRadialGradient(0, 0, 8, 0, 0, e.r + 26)
          aura.addColorStop(0, isFinal && e.phase2 ? 'rgba(255, 23, 85, 0.58)' : 'rgba(180, 66, 150, 0.38)'); aura.addColorStop(1, 'rgba(142, 60, 150, 0)')
          ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, e.r + 26, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = hw ? '#ffffff' : (isFinal ? '#2c153b' : '#2a224d'); ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = isFinal && e.phase2 ? '#ff1755' : '#ff5ea0'; ctx.lineWidth = 3.2; ctx.stroke()
          ctx.fillStyle = '#f8e2a8'; ctx.beginPath(); ctx.moveTo(-14, -e.r + 4); ctx.lineTo(-8, -e.r - 12); ctx.lineTo(0, -e.r - 2); ctx.lineTo(8, -e.r - 12); ctx.lineTo(14, -e.r + 4); ctx.closePath(); ctx.fill()
          ctx.fillStyle = '#ff1755'; ctx.beginPath(); ctx.arc(-10, -3, 4.2, 0, Math.PI * 2); ctx.arc(10, -3, 4.2, 0, Math.PI * 2); ctx.fill()
        }

        if (e.type !== 'boss' && e.type !== 'midboss' && e.hp < e.maxHp) {
          var bw = 28; ctx.fillStyle = 'rgba(0,0,0,0.58)'; ctx.fillRect(-bw * 0.5, -e.r - 11, bw, 3.6)
          ctx.fillStyle = '#f6a4be'; ctx.fillRect(-bw * 0.5, -e.r - 11, bw * Math.max(0, e.hp / e.maxHp), 3.6)
        }
        ctx.restore()
      }
    }

    function drawProjectiles() {
      for (var j = 0; j < projectiles.length; j++) {
        var pr = projectiles[j], ang = Math.atan2(pr.vy, pr.vx)
        if (pr.trail && pr.trail.length > 1) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'
          for (var t = 1; t < pr.trail.length; t++) {
            var frac = t / pr.trail.length
            ctx.strokeStyle = pr.fromPlayer ? pr.color : '#ff1755'
            ctx.globalAlpha = frac * (pr.fromPlayer ? 0.68 : 0.52)
            ctx.lineWidth = Math.min(26, pr.r * frac * (pr.fromPlayer ? 1.15 : 0.85)); ctx.lineCap = 'round'
            ctx.beginPath(); ctx.moveTo(pr.trail[t - 1].x, pr.trail[t - 1].y); ctx.lineTo(pr.trail[t].x, pr.trail[t].y); ctx.stroke()
          }
          ctx.restore()
        }
        ctx.save(); ctx.translate(pr.x, pr.y)
        if (!pr.fromPlayer) {
          /* 强制敌方色彩分层（无 shadowBlur 双层高对比发光：亮红/品红 + 纯白内芯） */
          ctx.rotate(ang)
          ctx.fillStyle = 'rgba(255, 23, 85, 0.34)'
          ctx.beginPath(); ctx.arc(0, 0, pr.r + 5, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#ff1755'; ctx.strokeStyle = '#ff72b0'; ctx.lineWidth = 2
          ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(0, -8); ctx.lineTo(-10, 0); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.fillStyle = '#ffffff'
          ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(0, -3.5); ctx.lineTo(-5, 0); ctx.lineTo(0, 3.5); ctx.closePath(); ctx.fill()
        } else if (pr.kind === 'crescent') {
          /* 爱音宽幅穿透月牙剑气（主角技能保留外发光 + 纯白内芯） */
          ctx.rotate(ang)
          ctx.shadowColor = '#ff3898'; ctx.shadowBlur = 16
          ctx.strokeStyle = '#ff4fa3'; ctx.lineWidth = 14; ctx.lineCap = 'round'
          ctx.beginPath(); ctx.arc(-pr.r * 0.45, 0, pr.r, -1.05, 1.05); ctx.stroke()
          ctx.strokeStyle = '#ffb8dc'; ctx.lineWidth = 8
          ctx.beginPath(); ctx.arc(-pr.r * 0.42, 0, pr.r, -0.95, 0.95); ctx.stroke()
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4
          ctx.beginPath(); ctx.arc(-pr.r * 0.4, 0, pr.r, -0.85, 0.85); ctx.stroke()
        } else if (pr.kind === 'emeraldBeam') {
          /* 若叶睦大招超宽翡翠贯通激光箭 */
          ctx.rotate(ang)
          ctx.shadowColor = '#28ff88'; ctx.shadowBlur = 20
          ctx.fillStyle = '#3bff96'
          ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(-42, -20); ctx.lineTo(-28, 0); ctx.lineTo(-42, 20); ctx.closePath(); ctx.fill()
          ctx.fillStyle = '#ffffff'
          ctx.beginPath(); ctx.moveTo(38, 0); ctx.lineTo(-32, -8); ctx.lineTo(-20, 0); ctx.lineTo(-32, 8); ctx.closePath(); ctx.fill()
        } else if (pr.kind === 'arrow') {
          /* 若叶睦翡翠穿透光矢（双层发光 + 纯白内芯，高性能无 shadowBlur） */
          ctx.rotate(ang)
          ctx.fillStyle = 'rgba(40, 255, 136, 0.34)'
          ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-13, -10.5); ctx.lineTo(-6, 0); ctx.lineTo(-13, 10.5); ctx.closePath(); ctx.fill()
          ctx.fillStyle = '#3bff96'
          ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-10, -7.5); ctx.lineTo(-4, 0); ctx.lineTo(-10, 7.5); ctx.closePath(); ctx.fill()
          ctx.fillStyle = '#ffffff'
          ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-5, -2.8); ctx.lineTo(-5, 2.8); ctx.closePath(); ctx.fill()
        } else if (pr.kind === 'star') {
          ctx.rotate(elapsed * 10)
          ctx.fillStyle = 'rgba(255, 229, 150, 0.3)'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = pr.color; ctx.beginPath()
          for (var k = 0; k < 8; k++) { var r = k % 2 === 0 ? 11 : 4.5, a = (Math.PI * k) / 4; if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
          ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fill()
        } else {
          ctx.fillStyle = 'rgba(120, 212, 255, 0.3)'; ctx.beginPath(); ctx.arc(0, 0, pr.r + 5, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = pr.color; ctx.beginPath(); ctx.arc(0, 0, pr.r, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold ' + Math.round(pr.r * 1.4) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♪', 0, pr.r * 0.45)
        }
        ctx.restore()
      }
    }

    function drawAdditiveVFX() {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'

      /* 爱音高对比厚重粉白刀光 */
      for (var si = 0; si < slashes.length; si++) {
        var s = slashes[si], sa = s.life / s.maxLife, rad = s.reach * (1.06 - sa * 0.12)
        ctx.save(); ctx.translate(s.x, s.y); ctx.lineCap = 'round'
        ctx.shadowColor = '#ff3898'; ctx.shadowBlur = 20
        ctx.strokeStyle = s.color; ctx.globalAlpha = sa * 0.58; ctx.lineWidth = (s.combo === 2 ? 36 : 26) * sa
        ctx.beginPath(); ctx.arc(0, 0, rad, s.ang - s.arcHalf, s.ang + s.arcHalf); ctx.stroke()
        ctx.strokeStyle = '#ff98ca'; ctx.globalAlpha = sa * 0.92; ctx.lineWidth = (s.combo === 2 ? 16 : 11) * sa
        ctx.beginPath(); ctx.arc(0, 0, rad, s.ang - s.arcHalf, s.ang + s.arcHalf); ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = sa; ctx.lineWidth = 5 * sa
        ctx.beginPath(); ctx.arc(0, 0, rad + 2, s.ang - s.arcHalf * 0.9, s.ang + s.arcHalf * 0.9); ctx.stroke()
        ctx.restore()
      }

      /* 祥子粗壮垂直月光音柱（高对比白芯 + 冰蓝外发光） */
      for (var spi = 0; spi < soundPillars.length; spi++) {
        var sp = soundPillars[spi], spa = sp.life / sp.maxLife
        var w = sp.r * 0.72 * (0.65 + spa * 0.55)
        ctx.save()
        ctx.shadowColor = '#4ca6ff'; ctx.shadowBlur = 24
        ctx.fillStyle = 'rgba(76, 166, 255, ' + (spa * 0.52).toFixed(2) + ')'
        ctx.fillRect(sp.x - w, sp.y - 520, w * 2, 520)
        ctx.fillStyle = 'rgba(176, 224, 255, ' + (spa * 0.85).toFixed(2) + ')'
        ctx.fillRect(sp.x - w * 0.55, sp.y - 520, w * 1.1, 520)
        ctx.fillStyle = 'rgba(255, 255, 255, ' + spa.toFixed(2) + ')'
        ctx.fillRect(sp.x - w * 0.25, sp.y - 520, w * 0.5, 520)
        ctx.restore()
      }

      /* 聚光激光炮台瞄准与光束 */
      for (var li = 0; li < laserBeams.length; li++) {
        var bm = laserBeams[li]
        ctx.save()
        if (!bm.fired) {
          var cr = 1 - bm.charge / bm.maxCharge
          ctx.strokeStyle = bm.evolved ? '#ffe28a' : '#ff7ec4'; ctx.lineWidth = 2.4
          ctx.beginPath(); ctx.arc(bm.x, bm.y, bm.r * (1.2 - cr * 0.4), 0, Math.PI * 2); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(bm.x - 14, bm.y); ctx.lineTo(bm.x + 14, bm.y); ctx.moveTo(bm.x, bm.y - 14); ctx.lineTo(bm.x, bm.y + 14); ctx.stroke()
        } else {
          var ba = bm.life / bm.maxLife, bw = bm.r * 0.65 * ba
          ctx.shadowColor = bm.evolved ? '#ffe28a' : '#ff4fa3'; ctx.shadowBlur = 24
          ctx.fillStyle = bm.evolved ? ('rgba(255, 226, 138, ' + (ba * 0.65).toFixed(2) + ')') : ('rgba(255, 96, 186, ' + (ba * 0.65).toFixed(2) + ')')
          ctx.fillRect(bm.x - bw, bm.y - 560, bw * 2, 560)
          ctx.fillStyle = 'rgba(255, 255, 255, ' + ba.toFixed(2) + ')'
          ctx.fillRect(bm.x - bw * 0.35, bm.y - 560, bw * 0.7, 560)
        }
        ctx.restore()
      }

      /* 若叶睦暴击斜向绿白十字「断弦」斩痕（双层高性能描边） */
      for (var ci = 0; ci < critScars.length; ci++) {
        var cs = critScars[ci], ca = cs.life / cs.maxLife
        ctx.save(); ctx.translate(cs.x, cs.y); ctx.rotate(cs.ang); ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(40, 255, 136, ' + (ca * 0.35).toFixed(2) + ')'; ctx.lineWidth = 14 * ca
        ctx.beginPath()
        ctx.moveTo(-cs.r, -cs.r * 0.85); ctx.lineTo(cs.r, cs.r * 0.85)
        ctx.moveTo(cs.r, -cs.r * 0.85); ctx.lineTo(-cs.r, cs.r * 0.85)
        ctx.stroke()
        ctx.strokeStyle = '#3bff96'; ctx.globalAlpha = ca * 0.92; ctx.lineWidth = 6.5 * ca; ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = ca; ctx.lineWidth = 2.6 * ca; ctx.stroke()
        ctx.restore()
      }

      /* 过关全屏星光冲击波 */
      if (clearWave) {
        var wa = clearWave.life / clearWave.maxLife
        ctx.save(); ctx.translate(clearWave.x, clearWave.y)
        ctx.strokeStyle = '#f6a4be'; ctx.globalAlpha = wa * 0.78; ctx.lineWidth = 24 * wa
        ctx.beginPath(); ctx.arc(0, 0, clearWave.r, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = wa; ctx.lineWidth = 6 * wa
        ctx.beginPath(); ctx.arc(0, 0, clearWave.r, 0, Math.PI * 2); ctx.stroke()
        ctx.restore()
      }

      for (var bi = 0; bi < blasts.length; bi++) {
        var b = blasts[bi], ba2 = b.life / b.maxLife, curR = b.r * (1.06 - ba2 * 0.32)
        ctx.save(); ctx.translate(b.x, b.y)
        ctx.strokeStyle = b.color; ctx.globalAlpha = ba2 * 0.88; ctx.lineWidth = 5.5 * ba2
        ctx.beginPath(); ctx.arc(0, 0, curR, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = ba2 * 0.75; ctx.lineWidth = 2 * ba2
        ctx.beginPath(); ctx.arc(0, 0, curR * 0.88, 0, Math.PI * 2); ctx.stroke()
        ctx.fillStyle = b.color; ctx.globalAlpha = ba2 * 0.18; ctx.beginPath(); ctx.arc(0, 0, curR, 0, Math.PI * 2); ctx.fill()
        ctx.restore()
      }

      for (var lbi = 0; lbi < bolts.length; lbi++) {
        var bmt = bolts[lbi], bma = bmt.life / bmt.maxLife
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'
        ctx.strokeStyle = bmt.color; ctx.globalAlpha = bma * 0.36; ctx.lineWidth = bmt.width * 4.0 * bma
        ctx.beginPath(); for (var p = 0; p < bmt.pts.length; p++) { if (p === 0) ctx.moveTo(bmt.pts[p].x, bmt.pts[p].y); else ctx.lineTo(bmt.pts[p].x, bmt.pts[p].y) } ctx.stroke()
        ctx.globalAlpha = bma * 0.86; ctx.lineWidth = bmt.width * 2.0 * bma; ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = bma; ctx.lineWidth = bmt.width * 0.8 * bma; ctx.stroke(); ctx.restore()
      }

      for (var spi4 = 0; spi4 < sparks.length; spi4++) {
        var spk = sparks[spi4], spa2 = spk.life / spk.maxLife
        ctx.strokeStyle = spk.color; ctx.globalAlpha = spa2; ctx.lineWidth = 2.4 * spa2; ctx.lineCap = 'round'
        ctx.beginPath(); ctx.moveTo(spk.x, spk.y); ctx.lineTo(spk.x - spk.vx * 0.04, spk.y - spk.vy * 0.04); ctx.stroke()
      }
      ctx.restore()
    }

    function drawMinimap() {
      if (!player || state === 'title') return
      var mw = viewH < 500 ? 96 : 124, mh = viewH < 500 ? 60 : 76
      var mx = 12
      // 移动端避开左半屏摇杆活动区，放左上角 HUD 下方；桌面端放左下角
      var my = isCoarsePointer ? 62 : (viewH - mh - 14)
      ctx.save()
      ctx.fillStyle = 'rgba(8, 12, 26, 0.62)'
      ctx.strokeStyle = 'rgba(180, 210, 255, 0.32)'; ctx.lineWidth = 1.2
      ctx.fillRect(mx, my, mw, mh); ctx.strokeRect(mx, my, mw, mh)

      var sx = mw / WORLD_W, sy = mh / WORLD_H
      ctx.strokeStyle = 'rgba(246, 164, 190, 0.55)'; ctx.lineWidth = 1
      ctx.strokeRect(mx + PLAY_MIN_X * sx, my + PLAY_MIN_Y * sy, PLAY_W * sx, PLAY_H * sy)

      for (var j = 0; j < enemies.length; j++) {
        var e = enemies[j]
        var isBoss = e.type === 'boss' || e.type === 'midboss'
        ctx.fillStyle = isBoss ? '#ffe28a' : '#ff2a6d'
        ctx.beginPath(); ctx.arc(mx + e.x * sx, my + e.y * sy, isBoss ? 2.8 : 1.3, 0, Math.PI * 2); ctx.fill()
      }
      if (shopEntity) {
        ctx.fillStyle = '#ffe28a'
        ctx.beginPath(); ctx.arc(mx + shopEntity.x * sx, my + shopEntity.y * sy, 3.6, 0, Math.PI * 2); ctx.fill()
      }
      ctx.fillStyle = CHARS[player.charId].accent
      ctx.beginPath(); ctx.arc(mx + player.x * sx, my + player.y * sy, 3.0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath(); ctx.arc(mx + player.x * sx, my + player.y * sy, 1.3, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
    }

    function drawOffscreenPointer(wx, wy, color, label) {
      var sx = (wx - camX) * camScale, sy = (wy - camY) * camScale
      if (sx >= 28 && sx <= viewW - 28 && sy >= 28 && sy <= viewH - 28) return
      var ang = Math.atan2(wy - player.y, wx - player.x)
      var rx = viewW * 0.42, ry = viewH * 0.38
      var ix = clamp(viewW * 0.5 + Math.cos(ang) * rx, 44, viewW - 44)
      var iy = clamp(viewH * 0.5 + Math.sin(ang) * ry, 58, viewH - 68)
      ctx.save(); ctx.translate(ix, iy)
      ctx.save(); ctx.rotate(ang)
      ctx.fillStyle = color
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-7, -7); ctx.lineTo(-3, 0); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill()
      ctx.restore()
      ctx.fillStyle = '#fff5f9'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(label, 0, 20)
      ctx.restore()
    }

    function render() {
      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, viewW, viewH)

      var sx = shake > 0 ? (Math.random() - 0.5) * shake : 0
      var sy = shake > 0 ? (Math.random() - 0.5) * shake : 0

      /* 全屏铺满渲染（彻底取消黑边裁切） */
      ctx.save()
      ctx.translate(sx, sy)
      ctx.scale(camScale, camScale)
      ctx.translate(-camX, -camY)

      drawArena()

      /* 环境飘浮粒子 */
      var scId = getScene(stageNum).id
      for (var f = 0; f < fireflies.length; f++) {
        var ff = fireflies[f], fa = 0.16 + 0.14 * Math.sin(elapsed * ff.speed + ff.phase)
        if (ff.x < camX - 20 || ff.x > camX + visW + 20 || ff.y < camY - 20 || ff.y > camY + visH + 20) continue
        ctx.fillStyle = scId === 'astral' ? ('rgba(156, 228, 255, ' + fa.toFixed(3) + ')') : ('rgba(' + CHARS[selectedCharId].rgb + ',' + fa.toFixed(3) + ')')
        ctx.beginPath(); ctx.arc(ff.x, ff.y + Math.sin(elapsed + ff.phase) * 4, ff.r, 0, Math.PI * 2); ctx.fill()
      }

      /* 1.0 秒刷怪红叉/光圈预警（无 shadowBlur 双层高对比亮红/品红 + 纯白内芯） */
      for (var rfi2 = 0; rfi2 < spawnRifts.length; rfi2++) {
        var rf2 = spawnRifts[rfi2], rRatio = 1 - rf2.timer / rf2.maxTimer
        ctx.save(); ctx.translate(rf2.x, rf2.y)
        ctx.strokeStyle = 'rgba(255, 23, 85, ' + (0.24 + rRatio * 0.22).toFixed(2) + ')'
        ctx.lineWidth = 7
        ctx.beginPath(); ctx.arc(0, 0, 24 - rRatio * 10, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = 'rgba(255, 32, 96, ' + (0.55 + rRatio * 0.45).toFixed(2) + ')'
        ctx.lineWidth = 2.8
        ctx.beginPath(); ctx.arc(0, 0, 24 - rRatio * 10, 0, Math.PI * 2); ctx.stroke()
        var xs = 9 + rRatio * 4
        ctx.beginPath(); ctx.moveTo(-xs, -xs); ctx.lineTo(xs, xs); ctx.moveTo(xs, -xs); ctx.lineTo(-xs, xs); ctx.stroke()
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4
        ctx.beginPath(); ctx.moveTo(-xs * 0.65, -xs * 0.65); ctx.lineTo(xs * 0.65, xs * 0.65); ctx.moveTo(xs * 0.65, -xs * 0.65); ctx.lineTo(-xs * 0.65, xs * 0.65); ctx.stroke()
        ctx.restore()
      }

      /* 倒计时最后 5 秒掉落物闪烁提示 */
      var blinkDrops = stagePhase === 'combat' && stageNum <= 20 && curTpl && !curTpl.bossType && stageTimer <= 5
      var dropAlpha = blinkDrops ? (0.35 + 0.65 * Math.abs(Math.sin(elapsed * 14))) : 1

      /* 经验星屑 */
      for (var xi2 = 0; xi2 < xpGems.length; xi2++) {
        var gm2 = xpGems[xi2]
        if (gm2.x < camX - 24 || gm2.x > camX + visW + 24 || gm2.y < camY - 24 || gm2.y > camY + visH + 24) continue
        var gsz = gm2.big ? 7.2 : 5.0
        ctx.save(); ctx.globalAlpha = dropAlpha; ctx.translate(gm2.x, gm2.y + Math.sin(elapsed * 6 + xi2) * 2)
        ctx.fillStyle = gm2.big ? 'rgba(255, 226, 138, 0.3)' : 'rgba(126, 240, 255, 0.28)'
        ctx.beginPath(); ctx.arc(0, 0, gsz + 4, 0, Math.PI * 2); ctx.fill()
        ctx.rotate(Math.PI * 0.25)
        ctx.fillStyle = gm2.big ? '#ffe48c' : '#7ef2ff'; ctx.fillRect(-gsz * 0.68, -gsz * 0.68, gsz * 1.36, gsz * 1.36)
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-gsz * 0.28, -gsz * 0.28, gsz * 0.56, gsz * 0.56)
        ctx.restore()
      }

      /* 金币 */
      for (var ci2 = 0; ci2 < goldCoins.length; ci2++) {
        var cn2 = goldCoins[ci2]
        if (cn2.x < camX - 24 || cn2.x > camX + visW + 24 || cn2.y < camY - 24 || cn2.y > camY + visH + 24) continue
        ctx.save(); ctx.globalAlpha = dropAlpha; ctx.translate(cn2.x, cn2.y + Math.sin(elapsed * 7 + ci2) * 2)
        ctx.fillStyle = 'rgba(255, 214, 92, 0.3)'; ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#ffd858'; ctx.strokeStyle = '#fff5c4'; ctx.lineWidth = 1.4
        ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        ctx.restore()
      }

      /* 特殊道具：全图磁铁 & 血包（双层外晕，无 shadowBlur） */
      for (var i = 0; i < pickups.length; i++) {
        var pk = pickups[i]
        ctx.save(); ctx.translate(pk.x, pk.y + Math.sin(elapsed * 5 + i) * 3)
        if (pk.type === 'magnet') {
          ctx.fillStyle = 'rgba(109, 242, 255, 0.16)'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = 'rgba(109, 242, 255, 0.34)'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = '#ff4b72'; ctx.lineWidth = 4.5
          ctx.beginPath(); ctx.arc(0, 1, 7.5, Math.PI, 0); ctx.stroke()
          ctx.fillStyle = '#ffffff'; ctx.fillRect(-9.5, 1, 4.5, 6); ctx.fillRect(5, 1, 4.5, 6)
        } else {
          ctx.fillStyle = 'rgba(255, 114, 166, 0.24)'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#ff7aa8'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♥', 0, 4.5)
        }
        ctx.restore()
      }

      /* 闪避残影 */
      for (var g = 0; g < ghosts.length; g++) {
        var gh = ghosts[g]
        drawChibiHero(player.charId, gh.x, gh.y, gh.facing, 0, 0, (gh.life / gh.maxLife) * 0.35, false, false)
      }

      drawShopEntity()
      drawEnemies()

      /* 自动锁定光环 */
      if (lockedTarget && enemies.indexOf(lockedTarget) !== -1 && stagePhase === 'combat') {
        ctx.save(); ctx.translate(lockedTarget.x, lockedTarget.y); ctx.rotate(elapsed * 2.5)
        ctx.strokeStyle = CHARS[player.charId].accent; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.8; ctx.setLineDash([7, 6])
        ctx.beginPath(); ctx.arc(0, 0, lockedTarget.r + 8, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
      }

      drawPlayerAndWeapon()
      drawAutonomousWeaponEntities()
      drawProjectiles()
      drawAdditiveVFX()

      for (var pi2 = 0; pi2 < particles.length; pi2++) {
        var pt = particles[pi2]; ctx.save(); ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife); ctx.fillStyle = pt.color
        if (pt.note) { ctx.font = 'bold 13px sans-serif'; ctx.fillText(pt.note, pt.x, pt.y) }
        else { ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill() }
        ctx.restore()
      }
      for (var fi3 = 0; fi3 < floatTexts.length; fi3++) {
        var ft = floatTexts[fi3]; ctx.save(); ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife)
        ctx.fillStyle = ft.color; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore()
      }

      ctx.restore() /* 结束世界坐标变换 */

      /* 受击屏幕边缘短暂红光提示 */
      if (hurtVignette > 0) {
        var ha = (hurtVignette / 0.38) * 0.55
        var vg = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, Math.min(viewW, viewH) * 0.25, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.65)
        vg.addColorStop(0, 'rgba(255, 23, 75, 0)')
        vg.addColorStop(1, 'rgba(255, 23, 75, ' + ha.toFixed(3) + ')')
        ctx.fillStyle = vg; ctx.fillRect(0, 0, viewW, viewH)
      }

      /* 屏幕空间 UI：屏幕外指引 + 小地图 */
      if (player && state !== 'title') {
        if (shopEntity) drawOffscreenPointer(shopEntity.x, shopEntity.y, '#ffe28a', '器材店')
        for (var bi2 = 0; bi2 < enemies.length; bi2++) {
          if (enemies[bi2].type === 'boss' || enemies[bi2].type === 'midboss') {
            drawOffscreenPointer(enemies[bi2].x, enemies[bi2].y, '#ff4d84', 'BOSS')
          }
        }
        drawMinimap()
      }

      ctx.restore()
    }

    /* =====================================================================
       LIVE 演出结算战报（动态砸章 A/S/SS/SSS + 本局伤害统计条 + 榜单速览一键上传）
       ===================================================================== */
    function computeLiveGrade() {
      var pts = score + stageNum * 120 + kills * 3
      if (stageNum >= 11 || pts >= 9500) return 'SSS'
      if (stageNum >= 6 || pts >= 4800) return 'SS'
      if (stageNum >= 3 || pts >= 1800) return 'S'
      return 'A'
    }

    function renderDamageBreakdown() {
      var entries = []
      var total = 0
      var ch = CHARS[player.charId]

      function pushItem(label, val, color) {
        if (!val || val <= 0) return
        total += val
        entries.push({ label: label, val: val, color: color })
      }
      pushItem(ch.title + ' · 普攻', damageStats.basic || 0, ch.accent)
      pushItem(ch.ultName + ' · 大招', damageStats.ult || 0, '#ffe28a')
      RELICS.forEach(function (r) {
        pushItem(r.name, damageStats['relic_' + r.id] || 0, r.color)
      })
      pushItem('护盾震波 / 其他', damageStats.other || 0, '#a8c8ff')

      entries.sort(function (a, b) { return b.val - a.val })
      elDmgTotal.textContent = '总伤害 ' + total.toLocaleString()
      elDamageBars.innerHTML = ''
      if (entries.length === 0) {
        elDamageBars.innerHTML = '<div class="aq-rank-empty">本局暂无伤害记录</div>'
        return
      }
      entries.slice(0, 6).forEach(function (item) {
        var pct = total > 0 ? Math.max(1, Math.round((item.val / total) * 100)) : 0
        var row = document.createElement('div')
        row.className = 'aq-dmg-row'
        row.innerHTML =
          '<div class="aq-dmg-label"><strong>' + item.label + '</strong><span>' + item.val.toLocaleString() + ' (' + pct + '%)</span></div>' +
          '<div class="aq-dmg-track"><div class="aq-dmg-fill" style="width:' + pct + '%;background:' + item.color + '"></div></div>'
        elDamageBars.appendChild(row)
      })
    }

    function fetchEndRankPreview() {
      var top = Math.max(score, bestScore)
      try { var sv = localStorage.getItem(NAME_KEY); if (sv && !elEndNameInput.value) elEndNameInput.value = sv } catch (e) {}
      elEndUploadBtn.disabled = top < 128
      elEndRankMsg.textContent = top < 128 ? ('满 128 分即可上传榜单（当前 ' + top + ' 分）') : ''
      elEndRankHint.textContent = '读取榜单中…'
      elEndRankPreview.innerHTML = '<li class="aq-rank-empty">正在读取当前排名…</li>'

      fetch(RANK_API + '/top?page=1&size=5', { mode: 'cors' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() })
        .then(function (data) {
          var board = Array.isArray(data.board) ? data.board : []
          var total = typeof data.total === 'number' ? data.total : board.length
          var estRank = 1
          for (var i = 0; i < board.length; i++) {
            if ((board[i].score || 0) > top) estRank++
          }
          elEndRankHint.textContent = board.length ? ('预估排名 #' + estRank + ' / ' + Math.max(total, estRank)) : '虚位以待'
          if (!board.length) { elEndRankPreview.innerHTML = '<li class="aq-rank-empty">榜单暂空，抢占榜首！</li>'; return }
          elEndRankPreview.innerHTML = ''
          board.slice(0, 5).forEach(function (item, idx) {
            var li = document.createElement('li'); li.className = 'aq-rank-row'
            li.innerHTML = '<span class="aq-rank-idx">#' + (idx + 1) + '</span><span class="aq-rank-name"></span><span class="aq-rank-score"></span>'
            li.querySelector('.aq-rank-name').textContent = String(item.name || '匿名')
            li.querySelector('.aq-rank-score').textContent = String(item.score || 0)
            elEndRankPreview.appendChild(li)
          })
        })
        .catch(function () {
          elEndRankHint.textContent = '离线预览'
          elEndRankPreview.innerHTML = '<li class="aq-rank-empty">本地预览离线状态，线上部署后自动同步排行榜</li>'
        })
    }

    function showGameOver() {
      state = 'gameover'
      clearRunSave()
      audio.setBgmScene('lobby')
      audio.stamp()
      elBossBar.hidden = true; elTimerPill.hidden = true; elNextStageBar.hidden = true
      if (elClearBanner) elClearBanner.hidden = true
      if (elStageIntro) elStageIntro.hidden = true

      var reached = stageNum > 20 ? ('无尽星海') : ((stageNum > 10 ? '困难第 ' : '普通第 ') + stageNum + ' 关')
      var grade = computeLiveGrade()
      elEndStamp.textContent = grade
      elEndStamp.className = 'aq-grade-stamp grade-' + grade
      // 强制重播动态砸章动画
      void elEndStamp.offsetWidth
      elEndStamp.classList.add('is-slam')

      elEndBadge.textContent = 'LIVE 演出结算战报'
      elEndTitle.textContent = CHARS[player.charId].name + ' · ' + reached
      elEndDesc.textContent = 'LV ' + player.level + ' · 武装 ' + relics.length + ' 件 · 剩余星音币 ' + gold
      elEndScore.textContent = String(score)
      elEndBest.textContent = String(bestScore)
      elEndKills.textContent = String(kills)
      elEndTime.textContent = formatClock(runElapsed)
      renderDamageBreakdown()
      fetchEndRankPreview()
      elEndMygoBox.hidden = !mygoUnlocked
      elEndOverlay.hidden = false
    }

    /* =====================================================================
       暂停、音频控制、构筑与完整榜单弹窗
       ===================================================================== */
    function syncAudioControlsUI() {
      var m = audio.isMuted()
      if (elMuteBtn) { elMuteBtn.setAttribute('aria-pressed', m ? 'true' : 'false'); elMuteBtn.textContent = m ? '静' : '声' }
      if (elPauseMuteBtn) elPauseMuteBtn.textContent = m ? '已静音（点击开启）' : '声音已开（点击静音）'
      var bv = Math.round(audio.getBgmVol() * 100), sv = Math.round(audio.getSfxVol() * 100)
      if (elBgmVol) elBgmVol.value = String(bv)
      if (elBgmVolVal) elBgmVolVal.textContent = bv + '%'
      if (elSfxVol) elSfxVol.value = String(sv)
      if (elSfxVolVal) elSfxVolVal.textContent = sv + '%'
    }

    function openPauseModal() {
      if (state !== 'playing' && state !== 'shop') return
      prevStateBeforePause = state
      state = 'paused'
      syncAudioControlsUI()
      elPauseModal.hidden = false
    }

    function closePauseModal() {
      elPauseModal.hidden = true
      if (state === 'paused') state = prevStateBeforePause || 'playing'
    }

    function openBuildModal() {
      if (!player) return
      var st = getStats()
      elBuildSummary.innerHTML =
        '<span>伤害 ×' + st.dmgMul.toFixed(2) + '</span>' +
        '<span>攻速 ×' + st.atkSpdMul.toFixed(2) + '</span>' +
        '<span>暴击 ' + Math.round(st.critRate * 100) + '%</span>' +
        '<span>移速 ' + Math.round(st.speed) + '</span>' +
        '<span>拾取 ' + Math.round(st.pickupRange) + 'px</span>'

      elBuildGear.innerHTML = ''
      if (!relics.length) {
        elBuildGear.innerHTML = '<div class="aq-build-gear-box" style="grid-column:1/-1"><strong>尚未装备独立武装</strong><small>拾取星屑升级或在关底中央「星音器材店」购买，最多可装备 6 件并升至 Lv.5 触发形态质变。</small></div>'
      } else {
        relics.forEach(function (item) {
          var r = findRelic(item.id)
          if (!r) return
          var box = document.createElement('div')
          box.className = 'aq-build-gear-box'
          box.innerHTML = '<strong><span class="aq-build-ico">' + getPixelIcon(r.id) + '</span>' + r.name + ' Lv.' + item.lv + '</strong><small>' + r.lvDesc[Math.min(item.lv - 1, r.lvDesc.length - 1)] + '</small>'
          elBuildGear.appendChild(box)
        })
      }

      elBuildList.innerHTML = ''
      var keysList = Object.keys(boons)
      if (!keysList.length) elBuildList.innerHTML = '<li class="aq-rank-empty" style="grid-column:1/-1">尚未叠加星音祝福</li>'
      else {
        keysList.forEach(function (id) {
          var b = BOONS.find(function (x) { return x.id === id })
          if (!b) return
          var li = document.createElement('li'); li.className = 'aq-build-item'
          li.innerHTML = '<div class="aq-build-item-left"><span class="aq-build-ico">' + getPixelIcon(b.id) + '</span><div><strong>' + b.name + '</strong><small>' + b.desc + '</small></div></div><span>×' + boons[id] + '</span>'
          elBuildList.appendChild(li)
        })
      }
      elBuildModal.hidden = false
    }

    var rankPage = 1, rankTotalPages = 1
    function fetchRank(page) {
      rankPage = Math.max(1, page || 1)
      elRankList.innerHTML = '<li class="aq-rank-empty">正在读取星音榜单…</li>'
      fetch(RANK_API + '/top?page=' + rankPage + '&size=8', { mode: 'cors' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() })
        .then(function (data) {
          var board = Array.isArray(data.board) ? data.board : []
          var total = typeof data.total === 'number' ? data.total : board.length
          rankTotalPages = Math.max(1, Math.ceil(total / 8))
          elRankPage.textContent = rankPage + ' / ' + rankTotalPages
          elRankPrev.disabled = rankPage <= 1; elRankNext.disabled = rankPage >= rankTotalPages
          if (!board.length) { elRankList.innerHTML = '<li class="aq-rank-empty">榜单暂空</li>'; return }
          elRankList.innerHTML = ''
          var base = (rankPage - 1) * 8
          board.forEach(function (item, idx) {
            var li = document.createElement('li'); li.className = 'aq-rank-row'
            var s1 = document.createElement('span'); s1.className = 'aq-rank-idx'; s1.textContent = '#' + (base + idx + 1)
            var s2 = document.createElement('span'); s2.className = 'aq-rank-name'; s2.textContent = String(item.name || '匿名')
            var s3 = document.createElement('span'); s3.className = 'aq-rank-score'; s3.textContent = String(item.score || 0)
            li.appendChild(s1); li.appendChild(s2); li.appendChild(s3); elRankList.appendChild(li)
          })
        })
        .catch(function () {
          elRankList.innerHTML = '<li class="aq-rank-empty">本地预览或离线状态下无法连接云端榜单，部署线上后自动可用</li>'
          elRankPage.textContent = '1 / 1'; elRankPrev.disabled = true; elRankNext.disabled = true
        })
    }

    function openRankModal() {
      var top = Math.max(score, bestScore)
      try { var sv = localStorage.getItem(NAME_KEY); if (sv && !elNameInput.value) elNameInput.value = sv } catch (e) {}
      elRankMsg.textContent = top < 128 ? ('最高分满 128 即可上传（当前 ' + top + ' 分）') : ('当前可上传最高分：' + top + ' 分')
      elSubmitBtn.disabled = top < 128; elRankModal.hidden = false; fetchRank(1)
    }

    function submitScoreToRank(nameRaw, msgEl, btnEl, onSuccess) {
      var top = Math.max(score, bestScore)
      if (top < 128) return
      var name = (nameRaw || '').trim()
      if (!/^[\u4e00-\u9fa5A-Za-z0-9 _-]{1,12}$/.test(name)) { msgEl.textContent = '名字需为 1 至 12 位中英文、数字或空格'; return }
      try { localStorage.setItem(NAME_KEY, name) } catch (err) {}
      btnEl.disabled = true; msgEl.textContent = '正在上传…'
      fetch(RANK_API + '/score', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, score: top }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d } }) })
        .then(function (res) {
          if (!res.ok || !res.data.ok) msgEl.textContent = (res.data && res.data.error) || '上传失败'
          else {
            msgEl.textContent = '已收录，当前第 ' + res.data.rank + ' 名（最高 ' + res.data.best + ' 分）'
            if (onSuccess) onSuccess()
          }
        })
        .catch(function () { msgEl.textContent = '本地预览受跨域限制，部署线上后可正常上传' })
        .then(function () { btnEl.disabled = false })
    }

    /* =====================================================================
       事件绑定（左半屏浮动虚拟摇杆 / 技能球 / 暂停 / 商店 / 键盘 / 音频解锁）
       ===================================================================== */
    function unlockOnFirstGesture() { audio.unlock() }
    window.addEventListener('pointerdown', unlockOnFirstGesture, { once: true })
    window.addEventListener('keydown', unlockOnFirstGesture, { once: true })

    document.querySelectorAll('.aq-char-card').forEach(function (card) {
      card.addEventListener('click', function () {
        audio.unlock()
        selectedCharId = card.dataset.char
        document.querySelectorAll('.aq-char-card').forEach(function (c) { c.classList.toggle('is-selected', c === card) })
        applyCharTheme(selectedCharId)
        elStartBtn.textContent = '以' + CHARS[selectedCharId].name + '登台'
      })
    })

    if (elDashOrb) elDashOrb.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); triggerDash() })
    if (elUltOrb) elUltOrb.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); triggerUlt() })
    elStartBtn.addEventListener('click', function () { startNewRun(selectedCharId) })
    elResumeBtn.addEventListener('click', resumeSavedRun)
    if (elStartRankBtn) elStartRankBtn.addEventListener('click', openRankModal)

    elContinueHardBtn.addEventListener('click', function () {
      elMileOverlay.hidden = true; state = 'playing'; loadStage(11)
    })
    if (elMileFinishBtn) elMileFinishBtn.addEventListener('click', function () {
      elMileOverlay.hidden = true
      clearRunSave()
      showGameOver()
    })
    elAgainBtn.addEventListener('click', function () {
      elEndOverlay.hidden = true; state = 'title'; elTimerPill.hidden = true
      audio.setBgmScene('lobby'); refreshResumeButton(); elStartOverlay.hidden = false
    })

    /* 暂停菜单事件 */
    if (elPauseBtn) elPauseBtn.addEventListener('click', openPauseModal)
    if (elPauseCloseBtn) elPauseCloseBtn.addEventListener('click', closePauseModal)
    if (elPauseResumeBtn) elPauseResumeBtn.addEventListener('click', closePauseModal)
    if (elPauseRankBtn) elPauseRankBtn.addEventListener('click', openRankModal)
    if (elPauseRestartBtn) elPauseRestartBtn.addEventListener('click', function () {
      elPauseModal.hidden = true; elShopOverlay.hidden = true; elBoonOverlay.hidden = true
      elBossBar.hidden = true; elTimerPill.hidden = true; elNextStageBar.hidden = true
      if (elClearBanner) elClearBanner.hidden = true
      if (elStageIntro) elStageIntro.hidden = true
      state = 'title'; audio.setBgmScene('lobby'); refreshResumeButton(); elStartOverlay.hidden = false
    })
    if (elPauseMuteBtn) elPauseMuteBtn.addEventListener('click', function () { audio.toggleMute(); syncAudioControlsUI() })
    if (elBgmVol) elBgmVol.addEventListener('input', function () { audio.setBgmVol(Number(elBgmVol.value) / 100); syncAudioControlsUI() })
    if (elSfxVol) elSfxVol.addEventListener('input', function () { audio.setSfxVol(Number(elSfxVol.value) / 100); syncAudioControlsUI() })

    /* 幕间商店事件 */
    if (elShopRefreshBtn) elShopRefreshBtn.addEventListener('click', function () {
      var cost = getRefreshCost()
      if (gold < cost) return
      gold -= cost
      shopRefreshCount++
      audio.coin()
      rollShopInventory(true)
      renderVitals()
      saveRunState(true, stageNum)
      renderShopUI()
    })
    if (elShopCloseBtn) elShopCloseBtn.addEventListener('click', closeShopModalKeepEntity)
    if (elShopNextBtn) elShopNextBtn.addEventListener('click', advanceFromShopToNextStage)
    if (elQuickNextBtn) elQuickNextBtn.addEventListener('click', advanceFromShopToNextStage)

    elBuildBtn.addEventListener('click', openBuildModal)
    elOpenRankBtn.addEventListener('click', openRankModal)
    elMileRankBtn.addEventListener('click', openRankModal)
    elRankPrev.addEventListener('click', function () { fetchRank(rankPage - 1) })
    elRankNext.addEventListener('click', function () { fetchRank(rankPage + 1) })

    elRankForm.addEventListener('submit', function (e) {
      e.preventDefault()
      submitScoreToRank(elNameInput.value, elRankMsg, elSubmitBtn, function () { fetchRank(1) })
    })
    if (elEndRankForm) elEndRankForm.addEventListener('submit', function (e) {
      e.preventDefault()
      submitScoreToRank(elEndNameInput.value, elEndRankMsg, elEndUploadBtn, function () { fetchEndRankPreview() })
    })

    elMuteBtn.addEventListener('click', function () { audio.unlock(); audio.toggleMute(); syncAudioControlsUI() })
    syncAudioControlsUI()

    document.querySelectorAll('[data-close]').forEach(function (btn) {
      btn.addEventListener('click', function () { var t = document.getElementById(btn.getAttribute('data-close')); if (t) t.hidden = true })
    })
    ;[elRankModal, elBuildModal].forEach(function (m) { m.addEventListener('click', function (e) { if (e.target === m) m.hidden = true }) })

    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return
      keys[e.code] = true
      if (state === 'draft') {
        if (e.key === '1') handleDraftCardTap(0)
        else if (e.key === '2') handleDraftCardTap(1)
        else if (e.key === '3') handleDraftCardTap(2)
        else if (e.code === 'Enter' && pendingChoiceIdx >= 0) { e.preventDefault(); confirmDraftChoice() }
        return
      }
      if (!elRankModal.hidden || !elBuildModal.hidden) {
        if (e.code === 'Escape') { elRankModal.hidden = true; elBuildModal.hidden = true }
        return
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault()
        if (state === 'paused') closePauseModal()
        else if (state === 'shop') closeShopModalKeepEntity()
        else if (state === 'playing') openPauseModal()
        return
      }
      if (state !== 'playing') return
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') { e.preventDefault(); triggerDash() }
      else if (e.code === 'KeyQ' || e.code === 'KeyE') { e.preventDefault(); triggerUlt() }
    })
    window.addEventListener('keyup', function (e) { keys[e.code] = false })

    canvas.addEventListener('pointerdown', function (e) {
      if (state !== 'playing' || !elRankModal.hidden || !elBuildModal.hidden) return
      if (e.pointerType === 'mouse' && e.button === 2) triggerDash()
    })
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault() })

    /* 左半屏浮动虚拟摇杆：在左半屏任意位置按下即于触点生成，松手消失 */
    var joyPointerId = null, joyOriginX = 0, joyOriginY = 0
    if (elTouchZone) {
      elTouchZone.addEventListener('pointerdown', function (e) {
        if (state !== 'playing' || !elRankModal.hidden || !elBuildModal.hidden) return
        if (e.pointerType === 'mouse' && e.button === 2) { triggerDash(); return }
        if (e.pointerType === 'mouse') return
        audio.unlock()
        joyPointerId = e.pointerId
        joyOriginX = e.clientX; joyOriginY = e.clientY
        elTouchZone.setPointerCapture(e.pointerId)
        elJoyBase.style.left = joyOriginX + 'px'
        elJoyBase.style.top = joyOriginY + 'px'
        elJoyKnob.style.transform = 'translate(0px, 0px)'
        elJoyBase.classList.add('is-active')
      })
      elTouchZone.addEventListener('pointermove', function (e) {
        if (e.pointerId !== joyPointerId) return
        var dx = e.clientX - joyOriginX, dy = e.clientY - joyOriginY
        var maxD = 42, d = hypot(dx, dy)
        if (d > maxD) { dx = (dx / d) * maxD; dy = (dy / d) * maxD }
        elJoyKnob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)'
        joyVec.x = dx / maxD; joyVec.y = dy / maxD
      })
      function endFloatingJoy(e) {
        if (e.pointerId !== joyPointerId) return
        joyPointerId = null; joyVec.x = 0; joyVec.y = 0
        elJoyKnob.style.transform = ''
        elJoyBase.classList.remove('is-active')
      }
      elTouchZone.addEventListener('pointerup', endFloatingJoy)
      elTouchZone.addEventListener('pointercancel', endFloatingJoy)
      elTouchZone.addEventListener('contextmenu', function (e) { e.preventDefault() })
    }

    window.addEventListener('resize', resize)
    resize()
    applyCharTheme('anon')
    renderRelicGrid()
    refreshResumeButton()

    var lastTime = performance.now()
    function loop(now) {
      // 优先预约下一帧，避免单帧异常导致游戏永久定格卡死
      requestAnimationFrame(loop)
      var dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      try {
        if (elBuildModal.hidden && elRankModal.hidden) step(dt)
      } catch (err) {
        frameErrorCount++
        if (frameErrorCount <= 10) console.error('[StarCorridor] step() 异常已捕获:', err)
      }
      try {
        render()
      } catch (err2) {
        frameErrorCount++
        if (frameErrorCount <= 10) console.error('[StarCorridor] render() 异常已捕获:', err2)
      }
    }
    requestAnimationFrame(loop)
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp)
  else initApp()
})()
