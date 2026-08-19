// =====================================================================
// 公共工具：API 调用、登录态管理、导航栏
// =====================================================================

// 后端 API 根路径
// GitHub Pages 部署时 → localtunnel 公网地址
// 本地运行时 → location.origin（前后端同端口）
const API_BASE = location.hostname.indexOf('github.io') !== -1
    ? 'https://yezidev.loca.lt'
    : location.origin;

// ---------- 登录态管理 ----------
const Auth = {
    /** 获取 token */
    getToken() {
        return localStorage.getItem('x-token');
    },
    /** 保存 token 和用户 */
    setToken(token) {
        localStorage.setItem('x-token', token);
    },
    setUser(user) {
        localStorage.setItem('user', JSON.stringify(user));
    },
    getUser() {
        const s = localStorage.getItem('user');
        return s ? JSON.parse(s) : null;
    },
    /** 注销 */
    clear() {
        localStorage.removeItem('x-token');
        localStorage.removeItem('user');
    },
    /** 是否已登录 */
    isLogin() {
        return !!this.getToken();
    },
    /** 校验：未登录则跳转登录页 */
    requireLogin() {
        if (!this.isLogin()) {
            location.href = 'login.html';
            return false;
        }
        return true;
    }
};

// ---------- 统一 AJAX 封装 ----------
function api(opt) {
    const url = (opt.url || '').startsWith('http') ? opt.url : API_BASE + opt.url;
    const ajaxOpt = {
        url: url,
        type: opt.method || opt.type || 'GET',
        contentType: opt.contentType || 'application/json;charset=UTF-8',
        dataType: 'json',
        headers: Object.assign({
            'X-Token': Auth.getToken(),
            'x-bypass-tunnel-verifier': '1'
        }, opt.headers || {}),
        data: opt.data ? (typeof opt.data === 'string' ? opt.data : JSON.stringify(opt.data)) : undefined,
        success(res) {
            if (res && res.code === 200) {
                if (opt.success) opt.success(res.data, res);
            } else if (res && res.code === 401) {
                Auth.clear();
                alert('登录已失效，请重新登录');
                location.href = 'login.html';
            } else {
                if (opt.error) opt.error(res);
                else alert('操作失败：' + (res && res.message ? res.message : '未知错误'));
            }
        },
        error(xhr) {
            if (xhr.status === 401) {
                Auth.clear();
                alert('登录已失效，请重新登录');
                location.href = 'login.html';
                return;
            }
            let msg = '网络异常';
            try {
                const text = xhr.responseText || '';
                if (text.indexOf('ngrok') !== -1 || text.indexOf('Visit Site') !== -1) {
                    alert('请先点击页面上的【Visit Site / 访问站点】按钮，确认访问后再登录');
                    return;
                }
                const r = JSON.parse(text);
                if (r && r.message) msg = r.message;
            } catch (e) {}
            if (opt.error) opt.error({ message: msg, xhr });
            else alert('请求失败：' + msg);
        }
    };
    $.ajax(ajaxOpt);
}

// ---------- 页面初始化工具 ----------
function initPage() {
    const user = Auth.getUser();
    if (user) {
        const nickname = user.nickname || user.username || '用户';
        $('#nav-user').html(`<span>欢迎，${nickname}</span> <a href="javascript:;" onclick="logout()" class="ms-2">退出</a>`);
    }
}

function logout() {
    if (confirm('确定要退出登录吗？')) {
        Auth.clear();
        location.href = 'login.html';
    }
}

function showNav(active) {
    let html = `
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark sticky-top">
        <div class="container-fluid">
            <a class="navbar-brand" href="dashboard.html">数据结构弱项定位系统</a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#nav">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="nav">
                <ul class="navbar-nav me-auto">
                    <li class="nav-item"><a class="nav-link ${active==='dashboard'?'active':''}" href="dashboard.html">📊 看板</a></li>
                    <li class="nav-item"><a class="nav-link ${active==='knowledge'?'active':''}" href="knowledge.html">📚 知识体系</a></li>
                    <li class="nav-item"><a class="nav-link ${active==='wrong'?'active':''}" href="wrong-question.html">✏️ 错题录入</a></li>
                    <li class="nav-item"><a class="nav-link ${active==='book'?'active':''}" href="wrong-book.html">📖 错题本</a></li>
                    <li class="nav-item"><a class="nav-link ${active==='analysis'?'active':''}" href="analysis.html">🔥 弱项分析</a></li>
                </ul>
                <ul class="navbar-nav">
                    <li class="nav-item" id="nav-user"></li>
                </ul>
            </div>
        </div>
    </nav>`;
    document.body.insertAdjacentHTML('afterbegin', html);
    initPage();
}
