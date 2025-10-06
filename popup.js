// 轻量级标签页管理器 - 弹窗脚本

// 简易 i18n 助手：优先使用 chrome.i18n，非扩展环境回退到内置字典
const I18N = (() => {
    const lang = (navigator.language || 'en').toLowerCase();
    const locale = lang.startsWith('zh') ? 'zh' : 'en';
    const fallback = {
        en: {
            popupTitle: 'Tab Manager',
            searchPlaceholder: 'Search tab title or URL...',
            clearSearchTitle: 'Clear search',
            storeAll: 'Store All',
            storeAllTitle: 'Store all inactive tabs',
            restoreStored: 'Restore Stored',
            restoreStoredTitle: 'Restore stored tabs',
            refresh: 'Refresh',
            refreshTitle: 'Refresh tab list',
            currentTabsTitle: 'Current Tabs',
            storedTabsTitle: 'Stored Tabs',
            selectAll: 'Select All',
            clearStored: 'Clear',
            restoreSelected: 'Restore Selected',
            deleteSelected: 'Delete Selected',
            storedEmptyText: 'No stored tabs yet',
            storedEmptyHint: 'Click the "Store All" button above to store current tabs',
            allTabsManagedTitle: 'Tab management complete',
            allTabsManagedDesc: 'All tabs are organized. Keep great browsing habits!',
            switchTabTitle: 'Switch to this tab',
            closeTabTitle: 'Close tab',
            restoreThisTabTitle: 'Restore this tab',
            deleteThisTabTitle: 'Delete this tab'
        },
        zh: {
            popupTitle: '标签页管理器',
            searchPlaceholder: '搜索标签页标题或网址...',
            clearSearchTitle: '清空搜索',
            storeAll: '收纳全部',
            storeAllTitle: '收纳所有非活跃标签页',
            restoreStored: '恢复收纳',
            restoreStoredTitle: '恢复已收纳的标签页',
            refresh: '刷新',
            refreshTitle: '刷新标签页列表',
            currentTabsTitle: '当前标签页',
            storedTabsTitle: '已收纳标签页',
            selectAll: '全选',
            clearStored: '清空',
            restoreSelected: '恢复选中',
            deleteSelected: '删除选中',
            storedEmptyText: '暂无已收纳的标签页',
            storedEmptyHint: '点击上方“收纳全部”按钮来收纳当前标签页',
            allTabsManagedTitle: '标签页管理完成',
            allTabsManagedDesc: '所有标签页都已整理完毕，保持良好的浏览习惯！',
            switchTabTitle: '切换到此标签页',
            closeTabTitle: '关闭标签页',
            restoreThisTabTitle: '恢复此标签页',
            deleteThisTabTitle: '删除此标签页'
        }
    };
    function t(key, subs) {
        try {
            if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getMessage) {
                const msg = chrome.i18n.getMessage(key, subs);
                if (msg) return msg;
            }
        } catch (_) {}
        const base = (fallback[locale] && fallback[locale][key]) || (fallback['en'] && fallback['en'][key]) || key;
        if (subs && subs.length) {
            return base.replace(/\$1/g, subs[0]);
        }
        return base;
    }
    return { t };
})();

function applyStaticI18n() {
    try {
        document.title = I18N.t('popupTitle');
        const titleEl = document.querySelector('.header .title');
        if (titleEl) titleEl.textContent = I18N.t('popupTitle');

        const searchInput = document.getElementById('searchInput');
        if (searchInput) searchInput.placeholder = I18N.t('searchPlaceholder');
        const clearSearchBtn = document.getElementById('clearSearch');
        if (clearSearchBtn) clearSearchBtn.title = I18N.t('clearSearchTitle');

        const storeAllBtn = document.getElementById('storeAllBtn');
        if (storeAllBtn) {
            storeAllBtn.title = I18N.t('storeAllTitle');
            // 保留图标，只替换文本节点
            const textNode = Array.from(storeAllBtn.childNodes).find(n => n.nodeType === Node.TEXT_NODE);
            if (textNode) textNode.textContent = ' ' + I18N.t('storeAll');
        }
        const restoreBtn = document.getElementById('restoreBtn');
        if (restoreBtn) {
            restoreBtn.title = I18N.t('restoreStoredTitle');
            const textNode = Array.from(restoreBtn.childNodes).find(n => n.nodeType === Node.TEXT_NODE);
            if (textNode) textNode.textContent = ' ' + I18N.t('restoreStored');
        }
        const refreshBtn = document.getElementById('refreshBtn');
        if (refreshBtn) {
            refreshBtn.title = I18N.t('refreshTitle');
            const textNode = Array.from(refreshBtn.childNodes).find(n => n.nodeType === Node.TEXT_NODE);
            if (textNode) textNode.textContent = ' ' + I18N.t('refresh');
        }

        const currentTitle = document.querySelector('.tabs-section .section-title');
        if (currentTitle) currentTitle.textContent = I18N.t('currentTabsTitle');
        const storedTitle = document.querySelector('.stored-section .section-title');
        if (storedTitle) storedTitle.textContent = I18N.t('storedTabsTitle');

        const selectAllStoredBtn = document.getElementById('selectAllStoredBtn');
        if (selectAllStoredBtn) selectAllStoredBtn.textContent = I18N.t('selectAll');
        const clearStoredBtn = document.getElementById('clearStoredBtn');
        if (clearStoredBtn) clearStoredBtn.textContent = I18N.t('clearStored');

        const restoreSelectedBtn = document.getElementById('restoreSelectedBtn');
        if (restoreSelectedBtn) restoreSelectedBtn.textContent = '📂 ' + I18N.t('restoreSelected');
        const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
        if (deleteSelectedBtn) deleteSelectedBtn.textContent = '🗑️ ' + I18N.t('deleteSelected');

        const storedEmptyState = document.getElementById('storedEmptyState');
        if (storedEmptyState) {
            const textEl = storedEmptyState.querySelector('.empty-text');
            const hintEl = storedEmptyState.querySelector('.empty-hint');
            if (textEl) textEl.textContent = I18N.t('storedEmptyText');
            if (hintEl) hintEl.textContent = I18N.t('storedEmptyHint');
        }

        const emptyState = document.getElementById('emptyState');
        if (emptyState) {
            const h3 = emptyState.querySelector('h3');
            const p = emptyState.querySelector('p');
            if (h3) h3.textContent = I18N.t('allTabsManagedTitle');
            if (p) p.textContent = I18N.t('allTabsManagedDesc');
        }
    } catch (e) {
        console.warn('applyStaticI18n 失败:', e);
    }
}
class TabManager {
    constructor() {
        this.tabs = [];
        this.storedTabs = [];
        this.filteredTabs = [];
        this.selectedStoredTabs = new Set();
        this.init();
    }

    init() {
        console.log('TabManager初始化开始');
        // 应用静态文案本地化
        applyStaticI18n();
        this.bindEvents();
        this.loadData();
    }

    bindEvents() {
        // 搜索功能
        const searchInput = document.getElementById('searchInput');
        const clearBtnById = document.getElementById('clearSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const val = e.target.value || '';
                // 切换清空按钮显示
                if (clearBtnById) {
                    clearBtnById.style.display = val ? 'block' : 'none';
                }
                this.filterTabs(val);
            });
        }

        // 清空搜索
        const clearBtn = document.querySelector('.clear-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                searchInput.value = '';
                this.filterTabs('');
                clearBtn.style.display = 'none';
            });
        }

        // 收纳所有标签页
        const storeAllBtn = document.getElementById('storeAllBtn');
        if (storeAllBtn) {
            storeAllBtn.addEventListener('click', () => {
                this.storeAllTabs();
            });
        }

        // 恢复标签页
        const restoreBtn = document.getElementById('restoreBtn');
        if (restoreBtn) {
            restoreBtn.addEventListener('click', () => {
                this.restoreStoredTabs();
            });
        }

        // 刷新
        const refreshBtn = document.getElementById('refreshBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadData();
            });
        }

        // 全选已收纳标签页
        const selectAllStoredBtn = document.getElementById('selectAllStoredBtn');
        if (selectAllStoredBtn) {
            selectAllStoredBtn.addEventListener('click', () => {
                this.toggleSelectAllStored();
            });
        }

        // 清空已收纳标签页
        const clearStoredBtn = document.getElementById('clearStoredBtn');
        if (clearStoredBtn) {
            clearStoredBtn.addEventListener('click', () => {
                this.clearStoredTabs();
            });
        }

        // 恢复选中的标签页
        const restoreSelectedBtn = document.getElementById('restoreSelectedBtn');
        if (restoreSelectedBtn) {
            restoreSelectedBtn.addEventListener('click', () => {
                this.restoreSelectedTabs();
            });
        }

        // 删除选中的标签页
        const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
        if (deleteSelectedBtn) {
            deleteSelectedBtn.addEventListener('click', () => {
                this.deleteSelectedTabs();
            });
        }
    }

    async loadData() {
        console.log('开始加载数据...');
        try {
            // 确保数组已初始化
            if (!Array.isArray(this.tabs)) {
                this.tabs = [];
            }
            if (!Array.isArray(this.storedTabs)) {
                this.storedTabs = [];
            }
            
            // 检查是否在扩展环境中
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                console.log('在扩展环境中，使用Chrome API');
                await this.loadRealData();
            } else {
                console.log('不在扩展环境中，使用模拟数据');
                this.loadMockData();
            }
            
            // 再次确保数据是数组
            if (!Array.isArray(this.tabs)) {
                this.tabs = [];
            }
            if (!Array.isArray(this.storedTabs)) {
                this.storedTabs = [];
            }
            
            console.log('数据加载完成:', { tabs: this.tabs.length, storedTabs: this.storedTabs.length });
            this.updateStats();
            this.filterAndRenderTabs();
            this.renderStoredTabs();
        } catch (error) {
            console.error('加载数据失败:', error);
            // 确保在错误情况下也有有效的数组
            this.tabs = [];
            this.storedTabs = [];
            this.loadMockData();
            this.updateStats();
            this.filterAndRenderTabs();
            this.renderStoredTabs();
        }
    }

    async loadRealData() {
        try {
            console.log('开始调用Chrome API获取数据...');
            
            // 获取所有标签页
            console.log('正在获取所有标签页...');
            const response = await chrome.runtime.sendMessage({ action: 'getAllTabs' });
            console.log('获取标签页响应:', response);
            // 正确解析返回的数据结构 { success: true, tabs: [...] }
            if (response && response.success && Array.isArray(response.tabs)) {
                this.tabs = response.tabs;
            } else {
                console.warn('获取标签页失败或数据格式异常，使用空列表');
                this.tabs = [];
            }
            
            // 获取存储的标签页
            console.log('正在获取存储的标签页...');
            const storedResponse = await chrome.runtime.sendMessage({ action: 'getStoredTabs' });
            console.log('获取存储标签页响应:', storedResponse);
            this.storedTabs = storedResponse.storedTabs || [];
            
            console.log('Chrome API数据加载完成:', { 
                tabs: this.tabs.length, 
                storedTabs: this.storedTabs.length 
            });
        } catch (error) {
            console.error('Chrome API调用失败:', error);
            console.log('降级使用模拟数据');
            this.loadMockData();
        }
    }

    loadMockData() {
        this.tabs = [
            { id: 1, title: 'GitHub', url: 'https://github.com', favIconUrl: null },
            { id: 2, title: 'Stack Overflow', url: 'https://stackoverflow.com', favIconUrl: null },
            { id: 3, title: 'MDN Web Docs', url: 'https://developer.mozilla.org', favIconUrl: null }
        ];
        this.storedTabs = [
            { title: '已收纳的网页', url: 'https://example.com', timestamp: Date.now() - 3600000 }
        ];
    }

    updateStats() {
        const tabCount = document.getElementById('tabCount');
        const storedCount = document.getElementById('storedCount');
        if (tabCount) {
            tabCount.textContent = I18N.t('tabCount', [String(this.tabs.length)]);
        }
        if (storedCount) {
            storedCount.textContent = I18N.t('storedCount', [String(this.storedTabs.length)]);
        }
    }

    filterTabs(query) {
        if (!query) {
            this.filteredTabs = [...this.tabs];
        } else {
            const lower = query.toLowerCase();
            this.filteredTabs = this.tabs.filter(tab => {
                const title = (tab.title || '').toLowerCase();
                const url = (tab.url || '').toLowerCase();
                return title.includes(lower) || url.includes(lower);
            });
        }
        this.updateFilteredCount(query);
        this.renderTabs();
    }

    filterAndRenderTabs() {
        this.filteredTabs = [...this.tabs];
        this.updateFilteredCount('');
        this.renderTabs();
    }

    updateFilteredCount(query) {
        const el = document.getElementById('filteredCount');
        if (!el) return;
        if (!query) {
            el.textContent = '';
        } else {
            el.textContent = I18N.t('foundCount', [String(this.filteredTabs.length)]);
        }
    }

    renderTabs() {
        // 修复容器ID，HTML中使用的是tabsList
        const container = document.getElementById('tabsList');
        if (!container) return;

        if (this.filteredTabs.length === 0) {
            container.innerHTML = `<div class="empty-state">${I18N.t('noMatchingTabs')}</div>`;
            return;
        }

        // 创建默认图标的SVG，避免转义问题
        const defaultIcon = 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect width="16" height="16" fill="#ddd"/></svg>');

        container.innerHTML = this.filteredTabs.map(tab => `
            <div class="tab-item" data-tab-id="${tab.id}">
                <div class="tab-info">
                    <img class="tab-favicon" src="${tab.favIconUrl || defaultIcon}" alt="" onerror="this.src='${defaultIcon}'">
                    <div class="tab-details">
                        <div class="tab-title">${this.escapeHtml(tab.title)}</div>
                        <div class="tab-url">${this.escapeHtml(tab.url)}</div>
                    </div>
                </div>
                <div class="tab-actions">
                    <button class="tab-btn switch-btn" data-action="switch" data-tab-id="${tab.id}" title="${I18N.t('switchTabTitle')}">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M8 0L6.59 1.41 12.17 7H0v2h12.17l-5.58 5.59L8 16l8-8z"/>
                        </svg>
                    </button>
                    <button class="tab-btn close-btn" data-action="close" data-tab-id="${tab.id}" title="${I18N.t('closeTabTitle')}">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8 2.146 2.854Z"/>
                        </svg>
                    </button>
                </div>
            </div>
        `).join('');
        
        // 添加事件监听器而不是内联事件处理器
        this.bindCurrentTabEvents();
    }

    renderStoredTabs() {
        const container = document.getElementById('storedTabsList');
        const emptyState = document.getElementById('storedEmptyState');
        const storedSection = document.getElementById('storedSection');
        
        if (!container) return;

        if (this.storedTabs.length === 0) {
            if (emptyState) emptyState.style.display = 'block';
            container.innerHTML = '';
            this.updateBatchActions();
            return;
        }

        if (emptyState) emptyState.style.display = 'none';

        // 创建默认图标的SVG，避免转义问题
        const defaultIcon = 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect width="16" height="16" fill="#ddd"/></svg>');

        container.innerHTML = this.storedTabs.map((tab, index) => `
            <div class="tab-item stored-tab-item ${this.selectedStoredTabs.has(index) ? 'selected' : ''}" data-index="${index}">
                <input type="checkbox" class="stored-tab-checkbox" ${this.selectedStoredTabs.has(index) ? 'checked' : ''}>
                <img class="tab-favicon" src="${tab.favIconUrl || defaultIcon}" 
                     alt="" onerror="this.src='${defaultIcon}'">
                <div class="tab-info">
                    <div class="tab-title" title="${this.escapeHtml(tab.title)}">${this.escapeHtml(tab.title)}</div>
                    <div class="tab-url" title="${this.escapeHtml(tab.url)}">${this.escapeHtml(tab.url)}</div>
                    <div class="tab-time">${this.formatTime(tab.timestamp)}</div>
                </div>
                <div class="stored-tab-actions">
                    <button class="tab-btn restore-stored-btn" data-action="restore" data-index="${index}" title="${I18N.t('restoreThisTabTitle')}">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M8 0L6.59 1.41 12.17 7H0v2h12.17l-5.58 5.59L8 16l8-8z"/>
                        </svg>
                    </button>
                    <button class="tab-btn delete-stored-btn" data-action="delete" data-index="${index}" title="${I18N.t('deleteThisTabTitle')}">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8 2.146 2.854Z"/>
                        </svg>
                    </button>
                </div>
            </div>
        `).join('');
        
        // 添加事件监听器而不是内联事件处理器
        this.bindStoredTabEvents();
        this.updateBatchActions();
    }

    async switchToTab(tabId) {
        try {
            console.log('准备切换到标签页:', tabId);
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                console.log('调用background脚本切换标签页');
                const response = await chrome.runtime.sendMessage({ 
                    action: 'switchToTab', 
                    tabId: parseInt(tabId) 
                });
                console.log('切换标签页响应:', response);
                
                if (response && response.success) {
                    console.log('标签页切换成功');
                    // 关闭popup
                    window.close();
                } else {
                    const message = response ? response.message : I18N.t('errorSwitchFailed');
                    console.error('切换标签页失败:', message);
                    this.showMessage(message);
                }
            } else {
                console.log('模拟切换标签页');
                this.showMessage(I18N.t('simulateAction'));
            }
        } catch (error) {
            console.error('切换标签页失败:', error);
            this.showMessage(I18N.t('errorSwitchFailed') + ': ' + error.message);
        }
    }

    async closeTab(tabId) {
        try {
            console.log('准备关闭标签页:', tabId);
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                console.log('调用background脚本关闭标签页');
                const response = await chrome.runtime.sendMessage({ 
                    action: 'closeTab', 
                    tabId: parseInt(tabId) 
                });
                console.log('关闭标签页响应:', response);
                
                if (response && response.success) {
                    console.log('标签页关闭成功，重新加载数据');
                    this.loadData();
                } else {
                    const message = response ? response.message : I18N.t('errorCloseFailed');
                    console.error('关闭标签页失败:', message);
                    this.showMessage(message);
                }
            } else {
                console.log('模拟关闭标签页');
                this.showMessage(I18N.t('simulateAction'));
            }
        } catch (error) {
            console.error('关闭标签页失败:', error);
            this.showMessage(I18N.t('errorCloseFailed') + ': ' + error.message);
        }
    }

    async storeAllTabs() {
        try {
            console.log('开始收纳所有标签页...');
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                console.log('调用background脚本收纳标签页');
                const response = await chrome.runtime.sendMessage({ action: 'storeAllTabs' });
                console.log('收纳标签页响应:', response);
                
                if (response && response.success) {
                    this.showMessage(I18N.t('storeSuccessCount', [String(response.count)]));
                    console.log('收纳成功，重新加载数据');
                    this.loadData();
                } else {
                    const message = response ? response.message : I18N.t('errorStoreFailed');
                    console.error('收纳失败:', message);
                    this.showMessage(message);
                }
            } else {
                console.log('模拟收纳所有标签页');
                this.showMessage(I18N.t('simulateAction'));
            }
        } catch (error) {
            console.error('收纳标签页失败:', error);
            this.showMessage(I18N.t('errorStoreFailed') + ': ' + error.message);
        }
    }

    async restoreStoredTabs() {
        try {
            console.log('开始恢复存储的标签页...');
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                console.log('调用background脚本恢复标签页');
                const response = await chrome.runtime.sendMessage({ action: 'restoreStoredTabs' });
                console.log('恢复标签页响应:', response);
                
                if (response && response.success) {
                    this.showMessage(I18N.t('restoreSuccessCount', [String(response.count)]));
                    console.log('恢复成功，重新加载数据');
                    this.loadData();
                } else {
                    const message = response ? response.message : I18N.t('errorRestoreFailed');
                    console.error('恢复失败:', message);
                    this.showMessage(message);
                }
            } else {
                console.log('模拟恢复标签页');
                this.showMessage(I18N.t('simulateAction'));
            }
        } catch (error) {
            console.error('恢复标签页失败:', error);
            this.showMessage(I18N.t('errorRestoreFailed') + ': ' + error.message);
        }
    }

    async restoreTab(index) {
        try {
            console.log('准备恢复收纳标签页:', index);
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                console.log('调用background脚本恢复收纳标签页');
                const response = await chrome.runtime.sendMessage({ 
                    action: 'restoreStoredTab', 
                    index: index 
                });
                console.log('恢复收纳标签页响应:', response);
                
                if (response && response.success) {
                    console.log('收纳标签页恢复成功');
                    this.showMessage(I18N.t('restoreSuccessWithTitle', [response.restoredTab.title]));
                    // 重新加载数据
                    await this.loadData();
                } else {
                    const message = response ? response.message : I18N.t('errorRestoreFailed');
                    console.error('恢复收纳标签页失败:', message);
                    this.showMessage(message);
                }
            } else {
                console.log('模拟恢复收纳标签页');
                this.showMessage(I18N.t('simulateAction'));
            }
        } catch (error) {
            console.error('恢复收纳标签页失败:', error);
            this.showMessage(I18N.t('errorRestoreFailed') + ': ' + error.message);
        }
    }

    // 恢复单个收纳标签页
    async restoreStoredTab(index) {
        try {
            console.log('准备恢复收纳标签页:', index);
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                const response = await chrome.runtime.sendMessage({ 
                    action: 'restoreStoredTab', 
                    index: index 
                });
                
                if (response && response.success) {
                    this.showMessage(I18N.t('restoreSuccessWithTitle', [response.restoredTab.title]));
                    // 从选中列表中移除
                    this.selectedStoredTabs.delete(index);
                    // 重新加载数据
                    await this.loadData();
                } else {
                    this.showMessage(response ? response.message : I18N.t('errorRestoreFailed'));
                }
            } else {
                this.showMessage(I18N.t('simulateAction'));
            }
        } catch (error) {
            console.error('恢复收纳标签页失败:', error);
            this.showMessage(I18N.t('errorRestoreFailed') + ': ' + error.message);
        }
    }

    // 删除单个收纳标签页
    async deleteStoredTab(index) {
        try {
            console.log('准备删除收纳标签页:', index);
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                const response = await chrome.runtime.sendMessage({ 
                    action: 'deleteStoredTab', 
                    index: index 
                });
                
                if (response && response.success) {
                    this.showMessage(I18N.t('deleteSuccessWithTitle', [response.deletedTab.title]));
                    // 从选中列表中移除
                    this.selectedStoredTabs.delete(index);
                    // 重新加载数据
                    await this.loadData();
                } else {
                    this.showMessage(response ? response.message : I18N.t('errorDeleteFailed'));
                }
            } else {
                this.showMessage(I18N.t('simulateAction'));
            }
        } catch (error) {
            console.error('删除收纳标签页失败:', error);
            this.showMessage(I18N.t('errorDeleteFailed') + ': ' + error.message);
        }
    }

    // 切换收纳标签页选择状态
    toggleStoredTabSelection(index) {
        if (this.selectedStoredTabs.has(index)) {
            this.selectedStoredTabs.delete(index);
        } else {
            this.selectedStoredTabs.add(index);
        }
        
        // 更新视觉状态
        const tabItem = document.querySelector(`.stored-tab-item[data-index="${index}"]`);
        if (tabItem) {
            if (this.selectedStoredTabs.has(index)) {
                tabItem.classList.add('selected');
            } else {
                tabItem.classList.remove('selected');
            }
        }
        
        this.updateBatchActions();
    }

    // 全选/取消全选收纳标签页
    toggleSelectAllStored() {
        const selectAllBtn = document.getElementById('selectAllStoredBtn');
        if (this.selectedStoredTabs.size === this.storedTabs.length) {
            // 取消全选
            this.selectedStoredTabs.clear();
            selectAllBtn.textContent = I18N.t('selectAll');
        } else {
            // 全选
            this.selectedStoredTabs.clear();
            for (let i = 0; i < this.storedTabs.length; i++) {
                this.selectedStoredTabs.add(i);
            }
            selectAllBtn.textContent = I18N.t('cancel');
        }
        this.renderStoredTabs();
    }

    // 更新批量操作区域
    updateBatchActions() {
        const batchActions = document.getElementById('batchActions');
        const selectedCount = document.getElementById('selectedCount');
        const selectAllBtn = document.getElementById('selectAllStoredBtn');
        
        if (batchActions && selectedCount) {
            if (this.selectedStoredTabs.size > 0) {
                batchActions.style.display = 'flex';
                selectedCount.textContent = I18N.t('selectedCount', [String(this.selectedStoredTabs.size)]);
            } else {
                batchActions.style.display = 'none';
            }
        }
        
        if (selectAllBtn) {
            selectAllBtn.textContent = this.selectedStoredTabs.size === this.storedTabs.length && this.storedTabs.length > 0 ? I18N.t('cancel') : I18N.t('selectAll');
        }
    }

    // 恢复选中的标签页
    async restoreSelectedTabs() {
        if (this.selectedStoredTabs.size === 0) {
            this.showMessage(I18N.t('pleaseSelectRestore'));
            return;
        }

        try {
            const selectedIndices = Array.from(this.selectedStoredTabs).sort((a, b) => b - a); // 从大到小排序
            let successCount = 0;
            
            for (const index of selectedIndices) {
                if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                    const response = await chrome.runtime.sendMessage({ 
                        action: 'restoreStoredTab', 
                        index: index 
                    });
                    
                    if (response && response.success) {
                        successCount++;
                    }
                }
            }
            
            this.selectedStoredTabs.clear();
            this.showMessage(I18N.t('restoreSuccessCount', [String(successCount)]));
            await this.loadData();
        } catch (error) {
            console.error('批量恢复失败:', error);
            this.showMessage(I18N.t('bulkRestoreFailed', [error.message]));
        }
    }

    // 删除选中的标签页
    async deleteSelectedTabs() {
        if (this.selectedStoredTabs.size === 0) {
            this.showMessage(I18N.t('pleaseSelectDelete'));
            return;
        }

        try {
            const selectedIndices = Array.from(this.selectedStoredTabs).sort((a, b) => b - a); // 从大到小排序
            let successCount = 0;
            
            for (const index of selectedIndices) {
                if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                    const response = await chrome.runtime.sendMessage({ 
                        action: 'deleteStoredTab', 
                        index: index 
                    });
                    
                    if (response && response.success) {
                        successCount++;
                    }
                }
            }
            
            this.selectedStoredTabs.clear();
            this.showMessage(I18N.t('deleteSuccessCount', [String(successCount)]));
            await this.loadData();
        } catch (error) {
            console.error('批量删除失败:', error);
            this.showMessage(I18N.t('bulkDeleteFailed', [error.message]));
        }
    }

    // 清空所有收纳标签页
    async clearStoredTabs() {
        if (this.storedTabs.length === 0) {
            this.showMessage(I18N.t('noStoredTabs'));
            return;
        }

        if (confirm(I18N.t('clearStoredConfirm', [String(this.storedTabs.length)]))) {
            try {
                if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                    await chrome.storage.local.set({ storedTabs: [] });
                    this.selectedStoredTabs.clear();
                    this.showMessage(I18N.t('clearStoredSuccess'));
                    await this.loadData();
                } else {
                    this.showMessage(I18N.t('simulateAction'));
                }
            } catch (error) {
                console.error('清空收纳标签页失败:', error);
                this.showMessage(I18N.t('clearStoredSuccess') + ': ' + error.message);
            }
        }
    }

    closeDuplicateTabs() {
        console.log('关闭重复标签页功能');
        this.showMessage('重复标签页检测功能开发中');
    }

    showMessage(text) {
        const messageEl = document.getElementById('message');
        if (messageEl) {
            messageEl.textContent = text;
            messageEl.style.display = 'block';
            setTimeout(() => {
                messageEl.style.display = 'none';
            }, 3000);
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    bindCurrentTabEvents() {
        const container = document.getElementById('tabsList');
        if (!container) return;

        // 为当前标签页的操作按钮添加事件监听器
        container.querySelectorAll('.tab-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const action = e.target.closest('.tab-btn').dataset.action;
                const tabId = parseInt(e.target.closest('.tab-btn').dataset.tabId);
                
                if (action === 'switch') {
                    this.switchToTab(tabId);
                } else if (action === 'close') {
                    this.closeTab(tabId);
                }
            });
        });
    }

    bindStoredTabEvents() {
        const container = document.getElementById('storedTabsList');
        if (!container) return;

        // 为复选框添加事件监听器
        container.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const index = parseInt(e.target.id.replace('stored-', ''));
                this.toggleStoredTabSelection(index);
            });
        });

        // 为整个标签页项目添加点击事件监听器（扩大选择区域）
        container.querySelectorAll('.stored-tab-item').forEach(item => {
            item.addEventListener('click', (e) => {
                // 如果点击的是操作按钮或复选框，不处理
                if (e.target.closest('.tab-actions') || e.target.type === 'checkbox') {
                    return;
                }
                
                // 获取索引并切换选择状态
                const index = parseInt(item.dataset.index);
                const checkbox = item.querySelector('input[type="checkbox"]');
                if (checkbox) {
                    checkbox.checked = !checkbox.checked;
                    this.toggleStoredTabSelection(index);
                }
            });
        });

        // 为操作按钮添加事件监听器
        container.querySelectorAll('.tab-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation(); // 防止触发父元素的点击事件
                const action = e.target.dataset.action;
                const index = parseInt(e.target.dataset.index);
                
                if (action === 'restore') {
                    this.restoreStoredTab(index);
                } else if (action === 'delete') {
                    this.deleteStoredTab(index);
                }
            });
        });
    }

    formatTime(timestamp) {
        const now = Date.now();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return I18N.t('formatDaysAgo', [String(days)]);
        if (hours > 0) return I18N.t('formatHoursAgo', [String(hours)]);
        if (minutes > 0) return I18N.t('formatMinutesAgo', [String(minutes)]);
        return I18N.t('formatJustNow');
    }
}

// 初始化
let tabManager;
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM加载完成，初始化TabManager');
    tabManager = new TabManager();
});