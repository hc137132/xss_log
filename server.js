const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

const logFilePath = path.join(__dirname, 'bbpos_loot_log.txt');

// 自动解析常用的各种 POST 传输格式
app.use(express.text({ type: '*/*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 跨域支持
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', '*');
    res.header('Access-Control-Allow-Methods', '*');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
});

// 【功能 1】：查看接口
app.get('/view-my-loot', (req, res, next) => {
    // 先把读取逻辑执行完发给浏览器，同时利用 next() 让万能捕获器继续记录这次访问
    if (fs.existsSync(logFilePath)) {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        const data = fs.readFileSync(logFilePath, 'utf-8');
        res.send(data || '目前还没有捕获到任何战利品...');
    } else {
        res.send('目前还没有捕获到任何战利品...');
    }
    next(); 
});

// 【功能 2】：清空接口
app.get('/clear', (req, res, next) => {
    fs.writeFileSync(logFilePath, '');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send('【系统提示】: 历史记录已全部清空！');
    next();
});

// 【核心 3】：万能中间件（拦截100%的请求，无视路径，最新请求插到最上面）
app.use((req, res) => {
    const time = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
    
    // 拼接标准的 Burp 原始请求头
    let rawRequest = `${req.method} ${req.url} HTTP/1.1\r\n`;
    
    for (const [key, value] of Object.entries(req.headers)) {
        const formattedKey = key.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('-');
        rawRequest += `${formattedKey}: ${value}\r\n`;
    }
    
    rawRequest += `\r\n`;

    if (req.body) {
        if (typeof req.body === 'object') {
            rawRequest += JSON.stringify(req.body, null, 2);
        } else {
            rawRequest += req.body;
        }
    }

    const logContent = `================================================================================
[时间]: ${time}

${rawRequest}
================================================================================\n`;


    let existingData = '';
    if (fs.existsSync(logFilePath)) {
        existingData = fs.readFileSync(logFilePath, 'utf-8');
    }
    
    fs.writeFileSync(logFilePath, logContent + existingData);

    // 如果还没有给浏览器返回响应（非view和clear路由），则返回OK
    if (!res.headersSent) {
        res.send('OK');
    }
});

app.listen(PORT);
