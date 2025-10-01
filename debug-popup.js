let debugLogs = [];

function log(message, type = 'info') {
    const timestamp = new Date().toLocaleTimeString();
    const logMessage = `[${timestamp}] ${message}`;
    debugLogs.push(logMessage);
    console.log(logMessage);
    
    const logsDiv = document.getElementById('debugLogs');
    logsDiv.textContent = debugLogs.join('\n');
    logsDiv.scrollTop = logsDiv.scrollHeight;
    
    // 更新状态
    document.getElementById('status').textContent = message;
    document.getElementById('status').style.color = type === 'error' ? '#c62828' : '#2e7d32';
}

function updateResult(elementId, message, isError = false) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.className = element.className.replace(/\s*(error|success)/, '') + (isError ? ' error' : ' success');
}

async function checkPermissions() {
    log('开始检查权限...');
    
    try {
        // 检查基本API
        const checks = [];
        
        if (typeof chrome === 'undefined') {
            checks.push('❌ chrome对象不存在');
        } else {
            checks.push('✅ chrome对象存在');
        }
        
        if (!chrome.tabs) {
            checks.push('❌ chrome.tabs API不可用');
        } else {
            checks.push('✅ chrome.tabs API可用');
            
            // 测试tabs.query权限
            try {
                const tabs = await chrome.tabs.query({});
                checks.push(`✅ tabs.query成功 (${tabs.length}个标签页)`);
                
                // 测试tabs.remove权限
                checks.push('✅ tabs.remove权限应该可用');
            } catch (error) {
                checks.push(`❌ tabs.query失败: ${error.message}`);
            }
        }
        
        if (!chrome.storage) {
            checks.push('❌ chrome.storage API不可用');
        } else {
            checks.push('✅ chrome.storage API可用');
            
            // 测试存储权限
            try {
                await chrome.storage.local.set({test: 'value'});
                await chrome.storage.local.get(['test']);
                await chrome.storage.local.remove(['test']);
                checks.push('✅ storage读写权限正常');
            } catch (error) {
                checks.push(`❌ storage权限测试失败: ${error.message}`);
            }
        }
        
        if (!chrome.runtime) {
            checks.push('❌ chrome.runtime API不可用');
        } else {
            checks.push('✅ chrome.runtime API可用');
        }
        
        updateResult('permissionResult', checks.join('\n'));
        log('权限检查完成');
        
    } catch (error) {
        log(`权限检查异常: ${error.message}`, 'error');
        updateResult('permissionResult', `权限检查异常: ${error.message}`, true);
    }
}

async function getTabsInfo() {
    log('获取标签页信息...');
    
    try {
        const tabs = await chrome.tabs.query({});
        const activeTabs = tabs.filter(tab => tab.active);
        const inactiveTabs = tabs.filter(tab => !tab.active);
        
        const info = [
            `总标签页数: ${tabs.length}`,
            `活跃标签页: ${activeTabs.length}`,
            `非活跃标签页: ${inactiveTabs.length}`,
            '',
            '活跃标签页:',
            ...activeTabs.map(tab => `  - ${tab.title} (${new URL(tab.url).hostname})`),
            '',
            '非活跃标签页:',
            ...inactiveTabs.slice(0, 5).map(tab => `  - ${tab.title} (${new URL(tab.url).hostname})`),
            inactiveTabs.length > 5 ? `  ... 还有 ${inactiveTabs.length - 5} 个` : ''
        ].filter(Boolean);
        
        updateResult('tabsInfo', info.join('\n'));
        log(`标签页信息获取完成: ${tabs.length}个标签页`);
        
    } catch (error) {
        log(`获取标签页信息失败: ${error.message}`, 'error');
        updateResult('tabsInfo', `获取失败: ${error.message}`, true);
    }
}

async function getStorageInfo() {
    log('检查存储信息...');
    
    try {
        const result = await chrome.storage.local.get(['storedTabs']);
        const storedTabs = result.storedTabs || [];
        
        const info = [
            `已存储标签页数: ${storedTabs.length}`,
            '',
            '最近存储的标签页:',
            ...storedTabs.slice(-3).map(tab => `  - ${tab.title} (${new Date(tab.timestamp).toLocaleString()})`)
        ];
        
        updateResult('tabsInfo', document.getElementById('tabsInfo').textContent + '\n\n' + info.join('\n'));
        log(`存储信息检查完成: ${storedTabs.length}个已存储标签页`);
        
    } catch (error) {
        log(`检查存储信息失败: ${error.message}`, 'error');
    }
}

async function testStoreFunction() {
    log('🔥 开始测试收纳功能...');
    updateResult('storeResult', '正在测试收纳功能...');
    
    try {
        // 先获取当前标签页状态
        const tabs = await chrome.tabs.query({});
        const inactiveTabs = tabs.filter(tab => !tab.active);
        
        log(`准备收纳 ${inactiveTabs.length} 个非活跃标签页`);
        
        if (inactiveTabs.length === 0) {
            updateResult('storeResult', '没有可收纳的标签页（只有当前活跃标签页）', true);
            log('没有可收纳的标签页', 'error');
            return;
        }
        
        // 发送收纳请求
        log('发送storeAllTabs消息到background...');
        const response = await chrome.runtime.sendMessage({
            action: 'storeAllTabs'
        });
        
        log(`收到background响应: ${JSON.stringify(response)}`);
        
        if (response && response.success) {
            updateResult('storeResult', `✅ 收纳成功！\n${response.message}\n收纳了 ${response.count || inactiveTabs.length} 个标签页`);
            log(`收纳成功: ${response.message}`);
            
            // 等待一下再检查结果
            setTimeout(async () => {
                const newTabs = await chrome.tabs.query({});
                log(`收纳后剩余标签页数: ${newTabs.length}`);
                getStorageInfo();
            }, 1000);
            
        } else {
            updateResult('storeResult', `❌ 收纳失败: ${response?.message || '未知错误'}`, true);
            log(`收纳失败: ${response?.message || '未知错误'}`, 'error');
        }
        
    } catch (error) {
        log(`收纳功能测试异常: ${error.message}`, 'error');
        updateResult('storeResult', `❌ 测试异常: ${error.message}`, true);
    }
}

async function testRestoreFunction() {
    log('测试恢复功能...');
    
    try {
        const response = await chrome.runtime.sendMessage({
            action: 'restoreStoredTabs'
        });
        
        if (response && response.success) {
            updateResult('storeResult', `✅ 恢复成功: ${response.message}`);
            log(`恢复成功: ${response.message}`);
            setTimeout(getTabsInfo, 1000);
        } else {
            updateResult('storeResult', `❌ 恢复失败: ${response?.message || '未知错误'}`, true);
            log(`恢复失败: ${response?.message || '未知错误'}`, 'error');
        }
    } catch (error) {
        log(`恢复功能测试异常: ${error.message}`, 'error');
        updateResult('storeResult', `❌ 恢复异常: ${error.message}`, true);
    }
}

async function clearStorage() {
    log('清空存储...');
    
    try {
        await chrome.storage.local.remove(['storedTabs']);
        updateResult('storeResult', '✅ 存储已清空');
        log('存储清空完成');
        getStorageInfo();
    } catch (error) {
        log(`清空存储失败: ${error.message}`, 'error');
        updateResult('storeResult', `❌ 清空失败: ${error.message}`, true);
    }
}

function clearLogs() {
    debugLogs = [];
    document.getElementById('debugLogs').textContent = '';
    log('日志已清空');
}

// 页面加载时自动运行检查
document.addEventListener('DOMContentLoaded', function() {
    log('调试器已加载');
    
    // 绑定事件监听器
    document.getElementById('checkPermissionsBtn').addEventListener('click', checkPermissions);
    document.getElementById('getTabsInfoBtn').addEventListener('click', getTabsInfo);
    document.getElementById('getStorageInfoBtn').addEventListener('click', getStorageInfo);
    document.getElementById('testStoreFunctionBtn').addEventListener('click', testStoreFunction);
    document.getElementById('testRestoreFunctionBtn').addEventListener('click', testRestoreFunction);
    document.getElementById('clearStorageBtn').addEventListener('click', clearStorage);
    document.getElementById('clearLogsBtn').addEventListener('click', clearLogs);
    
    setTimeout(() => {
        checkPermissions();
        setTimeout(getTabsInfo, 500);
    }, 100);
});