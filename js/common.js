// =====================================================================
// 公共工具：API 调用、登录态管理、导航栏
// =====================================================================

// 后端 API 根路径
// GitHub Pages 部署时 → ngrok 公网地址（因为前后端分离）
// 本地运行时 → location.origin（前后端同端口）
const API_BASE = location.hostname.indexOf('github.io') !== -1
    ? 'https://opt-savior-thumping.ngrok-free.dev'
    : location.origin;

// ---------- 登录态管理 ----------
const Auth = {
    /** 获取 token */
    getToken() {
        return localStorage.getItem('x-token') || '';
    },
    /** 保存 token */
    setToken(token) {
        localStorage.setItem('x-token', token);
    },
    /** 获取当前用户信息 */
    getUser() {
        const s = localStorage.getItem('user');
        return s ? JSON.parse(s) : null;
    },
    /** 保存用户信息 */
    setUser(user) {
        localStorage.setItem('user', JSON.stringify(user));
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
// 所有请求自动带 X-Token 头，统一处理 401 和业务错误
function api(opt) {
    const url = (opt.url || '').startsWith('http') ? opt.url : API_BASE + opt.url;
    const ajaxOpt = {
        url: url,
        type: opt.method || opt.type || 'GET',
        contentType: opt.contentType || 'application/json;charset=UTF-8',
        dataType: 'json',
        headers: Object.assign({ 'X-Token': Auth.getToken() }, opt.headers || {}),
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
    return $.ajax(ajaxOpt);
}

// GET / POST / PUT / DELETE 便捷方法
const Api = {
    get(url, params, success, error) {
        return api({ url, method: 'GET', data: params ? $.param(params) : undefined, contentType: 'application/x-www-form-urlencoded', success, error });
    },
    post(url, data, success, error) {
        return api({ url, method: 'POST', data, success, error });
    },
    put(url, data, success, error) {
        return api({ url, method: 'PUT', data, success, error });
    },
    patch(url, data, success, error) {
        return api({ url, method: 'PATCH', data, success, error });
    },
    del(url, success, error) {
        return api({ url, method: 'DELETE', success, error });
    }
};

// ---------- 公共导航栏 ----------
function renderNavbar(active) {
    const user = Auth.getUser();
    const nickname = user ? user.nickname : '';
    const items = [
        { key: 'dashboard', href: 'dashboard.html', text: '首页看板' },
        { key: 'knowledge', href: 'knowledge.html', text: '知识体系' },
        { key: 'wrong-question', href: 'wrong-question.html', text: '录错题' },
        { key: 'wrong-book', href: 'wrong-book.html', text: '错题本' },
        { key: 'analysis', href: 'analysis.html', text: '弱项分析' }
    ];
    const links = items.map(it =>
        `<li class="nav-item">
            <a class="nav-link ${active === it.key ? 'active' : ''}" href="${it.href}">${it.text}</a>
        </li>`).join('');
    const html = `
<nav class="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm">
  <div class="container">
    <a class="navbar-brand fw-bold" href="dashboard.html">
      <span class="text-warning">数据结构</span> 弱项定位系统
    </a>
    <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMain">
      <span class="navbar-toggler-icon"></span>
    </button>
    <div class="collapse navbar-collapse" id="navMain">
      <ul class="navbar-nav me-auto">${links}</ul>
      <div class="d-flex align-items-center text-light">
        <span class="me-3"><i class="bi bi-person-circle"></i> ${nickname}</span>
        <button class="btn btn-sm btn-outline-warning" onclick="logout()">退出</button>
      </div>
    </div>
  </div>
</nav>`;
    $('#navSlot').html(html);
}

function logout() {
    if (!confirm('确定要退出登录吗？')) return;
    Api.post('/auth/logout', {}, () => {
        Auth.clear();
        location.href = 'login.html';
    });
}

// ---------- 工具：格式化 ----------
function fmtTime(t) {
    if (!t) return '';
    return String(t).replace('T', ' ').substring(0, 19);
}
function fmtScore(v, suffix = '分') {
    if (v == null) return '-';
    const n = Number(v);
    if (isNaN(n)) return '-';
    return n.toFixed(2) + suffix;
}
function levelLabel(level) {
    return { weak: '薄弱', normal: '一般', good: '良好' }[level] || level;
}
function levelBadge(level) {
    return { weak: 'bg-danger', normal: 'bg-warning text-dark', good: 'bg-success' }[level] || 'bg-secondary';
}
function reasonLabel(r) {
    return {
        concept: '概念不清', thinking: '思路错误',
        calculation: '计算失误', careless: '粗心'
    }[r] || r;
}
function statusLabel(s) {
    return { new: '新录入', reviewing: '复习中', mastered: '已掌握' }[s] || s;
}
function statusBadge(s) {
    return { new: 'bg-info text-dark', reviewing: 'bg-warning text-dark', mastered: 'bg-success' }[s] || 'bg-secondary';
}
