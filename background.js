// 后台脚本 - 处理快捷键和标签页管理
chrome.commands.onCommand.addListener((command) => {
  if (command === 'open-tab-manager') {
    // 打开弹出窗口
    chrome.action.openPopup();
  }
});

// 获取所有标签页信息
async function getAllTabs() {
  try {
    const tabs = await chrome.tabs.query({});
    return tabs.map(tab => ({
      id: tab.id,
      title: tab.title,
      url: tab.url,
      favIconUrl: tab.favIconUrl,
      active: tab.active,
      windowId: tab.windowId
    }));
  } catch (error) {
    console.error('获取标签页失败:', error);
    return [];
  }
}

// 切换到指定标签页
async function switchToTab(tabId) {
  console.log('Background: 开始切换到标签页:', tabId);
  try {
    const tab = await chrome.tabs.get(tabId);
    console.log('Background: 获取到标签页信息:', tab.title);
    
    await chrome.tabs.update(tabId, { active: true });
    console.log('Background: 标签页已激活');
    
    await chrome.windows.update(tab.windowId, { focused: true });
    console.log('Background: 窗口已聚焦');
    
    return { success: true, message: '切换成功' };
  } catch (error) {
    console.error('Background: 切换标签页失败:', error);
    return { success: false, message: '切换失败: ' + error.message };
  }
}

// 关闭指定标签页
async function closeTab(tabId) {
  console.log('Background: 开始关闭标签页:', tabId);
  try {
    await chrome.tabs.remove(tabId);
    console.log('Background: 标签页已关闭');
    return { success: true, message: '关闭成功' };
  } catch (error) {
    console.error('Background: 关闭标签页失败:', error);
    return { success: false, message: '关闭失败: ' + error.message };
  }
}

// 收纳所有非活跃标签页
async function storeAllTabs() {
  try {
    console.log('Background: 开始执行storeAllTabs');
    
    // 获取所有标签页
    const tabs = await chrome.tabs.query({});
    console.log('Background: 获取到标签页总数:', tabs.length);
    
    // 分离活跃和非活跃标签页
    const activeTabs = tabs.filter(tab => tab.active);
    const inactiveTabs = tabs.filter(tab => !tab.active);
    
    console.log('Background: 活跃标签页数量:', activeTabs.length);
    console.log('Background: 非活跃标签页数量:', inactiveTabs.length);
    
    if (inactiveTabs.length === 0) {
      console.log('Background: 没有可收纳的标签页');
      return { success: false, message: '没有可收纳的标签页' };
    }

    // 准备存储的标签页信息
    const storedTabs = inactiveTabs.map(tab => ({
      title: tab.title,
      url: tab.url,
      favIconUrl: tab.favIconUrl,
      timestamp: Date.now()
    }));

    console.log('Background: 准备存储的标签页:', storedTabs.length);

    // 获取现有存储的标签页
    const result = await chrome.storage.local.get(['storedTabs']);
    const existingTabs = result.storedTabs || [];
    
    console.log('Background: 现有存储标签页数量:', existingTabs.length);
    
    // 合并并保存
    const allStoredTabs = [...existingTabs, ...storedTabs];
    await chrome.storage.local.set({
      storedTabs: allStoredTabs
    });

    console.log('Background: 标签页信息已保存到存储，总数:', allStoredTabs.length);

    // 关闭非活跃标签页
    const tabIds = inactiveTabs.map(tab => tab.id);
    console.log('Background: 准备关闭标签页ID:', tabIds);
    
    // 分批关闭标签页，避免一次性关闭太多导致问题
    for (let i = 0; i < tabIds.length; i += 10) {
      const batch = tabIds.slice(i, i + 10);
      console.log(`Background: 关闭第${Math.floor(i/10)+1}批标签页:`, batch);
      try {
        await chrome.tabs.remove(batch);
        console.log(`Background: 第${Math.floor(i/10)+1}批标签页关闭成功`);
      } catch (error) {
        console.error(`Background: 关闭第${Math.floor(i/10)+1}批标签页失败:`, error);
        // 继续处理下一批，不中断整个过程
      }
    }
    
    console.log('Background: 所有标签页处理完成');

    const result_msg = { 
      success: true, 
      message: `已收纳 ${inactiveTabs.length} 个标签页`,
      count: inactiveTabs.length,
      totalStored: allStoredTabs.length
    };
    
    console.log('Background: storeAllTabs执行成功:', result_msg);
    return result_msg;
  } catch (error) {
    console.error('Background: 收纳标签页失败:', error);
    console.error('Background: 错误详情:', error.stack);
    return { success: false, message: '收纳失败: ' + error.message, error: error.stack };
  }
}

// 恢复存储的标签页
async function restoreStoredTabs() {
  try {
    const result = await chrome.storage.local.get(['storedTabs']);
    const storedTabs = result.storedTabs || [];
    
    if (storedTabs.length === 0) {
      return { success: false, message: '没有已收纳的标签页' };
    }

    // 打开所有存储的标签页
    for (const tab of storedTabs) {
      await chrome.tabs.create({ url: tab.url, active: false });
    }

    // 清空存储
    await chrome.storage.local.set({ storedTabs: [] });

    return { 
      success: true, 
      message: `已恢复 ${storedTabs.length} 个标签页`,
      count: storedTabs.length 
    };
  } catch (error) {
    console.error('恢复标签页失败:', error);
    return { success: false, message: '恢复失败: ' + error.message };
  }
}

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background: 收到消息:', request);
  
  // 添加测试消息处理
  if (request.action === 'test') {
    console.log('Background: 处理测试消息:', request.data);
    sendResponse({ 
      success: true, 
      message: 'Background script is working!', 
      receivedData: request.data,
      timestamp: new Date().toISOString()
    });
    return true;
  }
  
  if (request.action === 'getAllTabs') {
    getAllTabs().then(tabs => {
      console.log('Background: 返回标签页数据，数量:', tabs.length);
      sendResponse({ success: true, tabs });
    }).catch(error => {
      console.error('Background: 获取标签页失败:', error);
      sendResponse({ success: false, error: error.message });
    });
    return true; // 保持消息通道开放
  }
  
  if (request.action === 'switchToTab') {
    switchToTab(request.tabId).then(result => {
      console.log('Background: 切换标签页结果:', result);
      sendResponse(result);
    }).catch(error => {
      console.error('Background: 切换标签页异常:', error);
      sendResponse({ success: false, message: error.message });
    });
    return true;
  }
  
  if (request.action === 'closeTab') {
    closeTab(request.tabId).then(result => {
      console.log('Background: 关闭标签页结果:', result);
      sendResponse(result);
    }).catch(error => {
      console.error('Background: 关闭标签页异常:', error);
      sendResponse({ success: false, message: error.message });
    });
    return true;
  }
  
  if (request.action === 'storeAllTabs') {
    console.log('Background: 开始处理storeAllTabs请求');
    storeAllTabs().then(result => {
      console.log('Background: 收纳标签页结果:', result);
      sendResponse(result);
    }).catch(error => {
      console.error('Background: 收纳标签页异常:', error);
      sendResponse({ success: false, message: error.message });
    });
    return true;
  }
  
  if (request.action === 'restoreStoredTabs') {
    restoreStoredTabs().then(result => {
      console.log('Background: 恢复标签页结果:', result);
      sendResponse(result);
    }).catch(error => {
      console.error('Background: 恢复标签页异常:', error);
      sendResponse({ success: false, message: error.message });
    });
    return true;
  }
  
  if (request.action === 'getStoredTabs') {
    chrome.storage.local.get(['storedTabs']).then(result => {
      console.log('获取存储标签页:', result.storedTabs?.length || 0, '个');
      sendResponse({ storedTabs: result.storedTabs || [] });
    }).catch(error => {
      console.error('获取存储标签页失败:', error);
      sendResponse({ storedTabs: [] });
    });
    return true;
  }
  
  if (request.action === 'restoreStoredTab') {
    const { index } = request;
    chrome.storage.local.get(['storedTabs']).then(result => {
      const storedTabs = result.storedTabs || [];
      if (index >= 0 && index < storedTabs.length) {
        const tabToRestore = storedTabs[index];
        // 创建新标签页
        chrome.tabs.create({
          url: tabToRestore.url,
          active: false
        }).then(newTab => {
          // 从存储中移除该标签页
          storedTabs.splice(index, 1);
          chrome.storage.local.set({ storedTabs }).then(() => {
            console.log('恢复单个标签页成功:', tabToRestore.title);
            sendResponse({ 
              success: true, 
              message: '恢复成功',
              restoredTab: tabToRestore,
              remainingCount: storedTabs.length
            });
          });
        }).catch(error => {
          console.error('恢复标签页失败:', error);
          sendResponse({ success: false, message: '恢复失败: ' + error.message });
        });
      } else {
        sendResponse({ success: false, message: '无效的标签页索引' });
      }
    }).catch(error => {
      console.error('获取存储标签页失败:', error);
      sendResponse({ success: false, message: '获取存储失败: ' + error.message });
    });
    return true;
  }
  
  if (request.action === 'deleteStoredTab') {
    const { index } = request;
    chrome.storage.local.get(['storedTabs']).then(result => {
      const storedTabs = result.storedTabs || [];
      if (index >= 0 && index < storedTabs.length) {
        const deletedTab = storedTabs.splice(index, 1)[0];
        chrome.storage.local.set({ storedTabs }).then(() => {
          console.log('删除收纳标签页成功:', deletedTab.title);
          sendResponse({ 
            success: true, 
            message: '删除成功',
            deletedTab: deletedTab,
            remainingCount: storedTabs.length
          });
        });
      } else {
        sendResponse({ success: false, message: '无效的标签页索引' });
      }
    }).catch(error => {
      console.error('删除收纳标签页失败:', error);
      sendResponse({ success: false, message: '删除失败: ' + error.message });
    });
    return true;
  }
  
  // 如果没有匹配的action，返回错误
  console.log('Background: 未知的action:', request.action);
  sendResponse({ success: false, message: '未知的操作: ' + request.action });
});

// 安装时的初始化
chrome.runtime.onInstalled.addListener(() => {
  console.log('轻量级标签页管理器已安装');
});