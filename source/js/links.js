/* 友链页：渲染 Halo 同步快照 /links/data.json + 接 Halo 原生自助申请接口 */
(function () {
  'use strict'

  var HALO_API = 'https://halo.waxen233.top/apis/api.link.halo.run/v1alpha1'
  var FETCH_TIMEOUT = 8000
  var PROBLEM_MESSAGES = {
    '400 https://halo.run/probs/invalid-link-application': '内容有点问题，检查一下地址和名称。',
    '400 https://halo.run/probs/invalid-link-application-captcha': '验证码错误或已过期。',
    '403 https://halo.run/probs/link-application-disabled': '申请通道还没开。',
    '409 https://halo.run/probs/duplicate-link-application': '这个站点已经申请过了。',
    '409 https://halo.run/probs/link-application-capacity-reached': '待审核已经排满了，晚点再来。',
    '429 https://halo.run/probs/request-not-permitted': '提交太频繁，歇一会儿再试。',
    '503 https://halo.run/probs/link-application-unavailable': '服务暂时不可用。'
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function initial(name) {
    var text = String(name || '').trim()
    return text ? text.charAt(0).toUpperCase() : '链'
  }

  function fetchWithTimeout(url, options) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null
    var id = setTimeout(function () { if (ctrl) ctrl.abort() }, FETCH_TIMEOUT)
    var opts = Object.assign({ signal: ctrl ? ctrl.signal : undefined }, options || {})
    return fetch(url, opts).finally(function () { clearTimeout(id) })
  }

  function card(link) {
    var name = esc(link.name || '未命名站点')
    var url = esc(link.url || '#')
    var description = link.description ? '<div class="link-description">' + esc(link.description) + '</div>' : ''
    var avatarStyle = 'grid-column:1;justify-self:start;width:40px;height:40px;border-radius:50%;object-fit:cover'
    var avatar = link.logo
      ? '<img class="link-avatar" style="' + avatarStyle + '" src="' + esc(link.logo) + '" alt="" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'inline-flex\'"><span class="link-avatar-fallback" style="display:none">' + esc(initial(link.name)) + '</span>'
      : '<span class="link-avatar-fallback" style="' + avatarStyle + '">' + esc(initial(link.name)) + '</span>'

    return (
      '<a class="link-card" href="' + url + '" target="_blank" rel="noopener noreferrer" title="' + name + '" style="display:grid;grid-template-columns:40px minmax(0,1fr);column-gap:12px;align-items:center;justify-items:start;padding:14px 16px;text-align:left">' +
        avatar +
        '<div class="link-copy" style="grid-column:2;min-width:0;text-align:left">' +
          '<div class="link-name">' + name + '</div>' +
          description +
        '</div>' +
      '</a>'
    )
  }

  function applyMarkup() {
    return (
      '<section class="links-apply">' +
        '<div class="links-apply-head">' +
          '<div>' +
            '<h2 class="links-group-title">交换友链</h2>' +
            '<p class="links-apply-note">留下你的站点，审核通过后会出现在这里。</p>' +
          '</div>' +
          '<button class="links-apply-toggle" type="button" aria-expanded="false">申请友链</button>' +
        '</div>' +
        '<form class="links-apply-form" hidden novalidate>' +
          '<div class="links-field-grid">' +
            '<label class="links-field"><span>网站地址 <i>*</i></span><input name="url" type="url" required placeholder="https://example.com"></label>' +
            '<label class="links-field"><span>网站名称 <i>*</i></span><input name="displayName" type="text" required maxlength="80" placeholder="你的站点名字"></label>' +
            '<label class="links-field"><span>头像 / Logo</span><input name="logo" type="url" placeholder="https://example.com/avatar.png"></label>' +
            '<label class="links-field"><span>联系邮箱</span><input name="email" type="email" placeholder="方便回信，可不填"></label>' +
            '<label class="links-field links-field-wide"><span>一句话介绍</span><input name="description" type="text" maxlength="120" placeholder="你在写什么"></label>' +
            '<label class="links-field"><span>反链页面</span><input name="backlink" type="url" placeholder="https://example.com/links"></label>' +
            '<label class="links-field"><span>RSS / Atom</span><input name="feedUrls" type="text" placeholder="https://example.com/atom.xml"></label>' +
          '</div>' +
          '<div class="links-captcha-row">' +
            '<img class="links-captcha-image" alt="验证码" width="160" height="48">' +
            '<label class="links-field links-captcha-field"><span>验证码 <i>*</i></span><input name="captchaCode" type="text" required maxlength="5" autocomplete="off" placeholder="五位字符"></label>' +
            '<button class="links-captcha-refresh" type="button">换一张</button>' +
          '</div>' +
          '<div class="links-apply-actions">' +
            '<button class="links-apply-submit" type="submit">提交申请</button>' +
          '</div>' +
        '</form>' +
        '<p class="links-apply-status" role="status" aria-live="polite"></p>' +
      '</section>'
    )
  }

  function mountApply(app) {
    var wrap = document.createElement('div')
    wrap.innerHTML = applyMarkup()
    app.appendChild(wrap.firstChild)

    var section = app.querySelector('.links-apply')
    var toggle = section.querySelector('.links-apply-toggle')
    var form = section.querySelector('.links-apply-form')
    var image = section.querySelector('.links-captcha-image')
    var refresh = section.querySelector('.links-captcha-refresh')
    var submit = section.querySelector('.links-apply-submit')
    var status = section.querySelector('.links-apply-status')
    var challengeId = null
    var submitting = false

    function setStatus(text, kind) {
      status.textContent = text || ''
      status.dataset.kind = kind || ''
    }

    function refreshCaptcha() {
      challengeId = null
      image.removeAttribute('src')
      setStatus('正在取验证码…')
      return fetchWithTimeout(HALO_API + '/link-applications/captcha', {
        method: 'POST',
        credentials: 'omit',
        headers: { Accept: 'application/json' }
      })
        .then(function (response) {
          if (response.status === 404) {
            var closed = new Error('closed')
            closed.closed = true
            throw closed
          }
          if (!response.ok) throw new Error('HTTP ' + response.status)
          return response.json()
        })
        .then(function (payload) {
          challengeId = payload.challengeId
          image.src = payload.image
          setStatus('')
          submit.disabled = false
        })
        .catch(function (error) {
          setStatus(
            error && error.closed
              ? '申请通道还没开，可以先去留言板找我。'
              : '验证码加载失败，点「换一张」重试。',
            'error'
          )
          submit.disabled = true
        })
    }

    function open() {
      form.hidden = false
      toggle.setAttribute('aria-expanded', 'true')
      if (!challengeId) refreshCaptcha()
    }

    function close() {
      form.hidden = true
      toggle.setAttribute('aria-expanded', 'false')
    }

    toggle.addEventListener('click', function () {
      if (form.hidden) open()
      else close()
    })

    refresh.addEventListener('click', refreshCaptcha)

    form.addEventListener('submit', function (event) {
      event.preventDefault()
      if (submitting) return
      var data = new FormData(form)
      var fields = {
        url: String(data.get('url') || '').trim(),
        displayName: String(data.get('displayName') || '').trim(),
        logo: String(data.get('logo') || '').trim(),
        description: String(data.get('description') || '').trim(),
        email: String(data.get('email') || '').trim(),
        backlink: String(data.get('backlink') || '').trim()
      }
      var feedUrls = String(data.get('feedUrls') || '')
        .split(/\r?\n/)
        .map(function (item) { return item.trim() })
        .filter(Boolean)
      var captchaCode = String(data.get('captchaCode') || '').trim()

      if (!fields.url || !fields.displayName) {
        setStatus('网站地址和网站名称要填。', 'error')
        return
      }
      if (!challengeId) {
        setStatus('验证码失效了，点「换一张」重试。', 'error')
        return
      }
      if (!captchaCode) {
        setStatus('先把验证码填上。', 'error')
        return
      }

      submitting = true
      submit.disabled = true
      setStatus('正在提交…')

      fetchWithTimeout(HALO_API + '/link-applications', {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.assign({}, fields, {
          feedUrls: feedUrls,
          challengeId: challengeId,
          captchaCode: captchaCode
        }))
      })
        .then(function (response) {
          if (response.status === 201) {
            form.reset()
            close()
            setStatus('已提交，等审核通过后就会出现在这里。', 'success')
            return null
          }
          var type = response.headers.get('content-type') || ''
          if (type.indexOf('application/problem+json') === -1) {
            throw new Error('HTTP ' + response.status)
          }
          return response.json().then(function (problem) {
            var key = String(problem.status) + ' ' + String(problem.type)
            throw new Error(PROBLEM_MESSAGES[key] || '提交失败，请稍后再试。')
          })
        })
        .catch(function (error) {
          setStatus(error && error.message ? error.message : '提交失败，请稍后再试。', 'error')
          refreshCaptcha()
        })
        .finally(function () {
          submitting = false
          submit.disabled = false
        })
    })
  }

  function render(app, data) {
    var groups = (data && Array.isArray(data.groups) ? data.groups : [])
      .filter(function (group) { return group && Array.isArray(group.links) && group.links.length })

    if (!groups.length) {
      app.innerHTML = '<div class="links-empty">友链还在慢慢攒。等有想交换的站点，会在这里补上。</div>'
      mountApply(app)
      app.dataset.loaded = '1'
      return
    }

    app.innerHTML = groups.map(function (group) {
      return (
        '<section class="links-group">' +
          '<h2 class="links-group-title">' + esc(group.displayName || '友链') + '</h2>' +
          '<div class="links-grid">' + group.links.map(card).join('') + '</div>' +
        '</section>'
      )
    }).join('')
    mountApply(app)
    app.dataset.loaded = '1'
  }

  function init() {
    var app = document.getElementById('links-app')
    if (!app || app.dataset.loaded === '1' || app.dataset.loading === '1') return
    app.dataset.loading = '1'

    fetchWithTimeout('/links/data.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status)
        return response.json()
      })
      .then(function (data) {
        render(app, data)
      })
      .catch(function () {
        app.innerHTML = '<div class="links-error">友链读取失败，请稍后再来。</div>'
        mountApply(app)
        app.dataset.loaded = '1'
      })
      .finally(function () {
        app.dataset.loading = '0'
      })
  }

  window.__linksInit = init
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
