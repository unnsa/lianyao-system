/**
 * 主程序模块
 * 初始化游戏系统，管理界面交互
 */

// 全局配置
let GameConfig = null;
let SkillsData = null;

// 游戏状态
const GameState = {
    pets: [],           // 当前宠物列表
    history: [],        // 操作历史
    selectedPets: [],   // 选中的宠物（用于合宠）
    currentPet: null,   // 当前操作的宠物
    skillBooks: []      // 可用的技能书
};

/**
 * 初始化游戏
 */
async function initGame() {
    try {
        // 加载配置和数据
        const [configRes, skillsRes] = await Promise.all([
            fetch('data/config.json'),
            fetch('data/skills.json')
        ]);
        
        GameConfig = await configRes.json();
        SkillsData = await skillsRes.json();
        
        // 初始化各系统
        SkillSystem.init(SkillsData.skills, GameConfig);
        FusionSystem.init(GameConfig);
        BookSystem.init(GameConfig);
        
        // 生成初始宠物
        generateInitialPets();
        
        // 生成技能书
        generateSkillBooks();
        
        // 渲染界面
        renderAll();
        
        // 绑定事件
        bindEvents();
        
        console.log('游戏初始化完成');
    } catch (error) {
        console.error('初始化失败:', error);
        alert('游戏初始化失败，请刷新页面重试');
    }
}

/**
 * 生成初始宠物
 */
function generateInitialPets() {
    GameState.pets = [];
    for (let i = 0; i < 6; i++) {
        const pet = Pet.createRandom();
        GameState.pets.push(pet);
    }
}

/**
 * 生成技能书
 */
function generateSkillBooks() {
    GameState.skillBooks = [];
    const skillNames = SkillSystem.getAllSkillNames();
    
    // 为每个技能生成几本书
    for (const name of skillNames) {
        const count = Utils.randomInt(1, 3);
        for (let i = 0; i < count; i++) {
            GameState.skillBooks.push(SkillSystem.createSkillBook(name));
        }
    }
}

/**
 * 渲染所有界面
 */
function renderAll() {
    renderPetList();
    renderSkillBooks();
    renderFiveElements();
    renderHistory();
    updateStats();
}

/**
 * 渲染宠物列表
 */
function renderPetList() {
    const container = document.getElementById('pet-list');
    if (!container) return;
    
    container.innerHTML = GameState.pets.map((pet, index) => {
        const visual = pet.getElementVisual();
        const skills = pet.getSkillDetails();
        const score = pet.calculateScore();
        
        return `
            <div class="pet-card ${GameState.selectedPets.includes(index) ? 'selected' : ''}" 
                 data-index="${index}" onclick="togglePetSelection(${index})">
                <div class="pet-header" style="background: ${visual.bgColor}">
                    <span class="pet-element">${visual.icon} ${pet.element}</span>
                    <span class="pet-name">${pet.name}</span>
                    <span class="pet-generation">第${pet.generation}代</span>
                </div>
                <div class="pet-body">
                    <div class="pet-stats">
                        <div class="stat-row">
                            <span class="stat-label">攻击资质</span>
                            <span class="stat-value">${Utils.formatNumber(pet.qualifications.attack)}</span>
                        </div>
                        <div class="stat-row">
                            <span class="stat-label">防御资质</span>
                            <span class="stat-value">${Utils.formatNumber(pet.qualifications.defense)}</span>
                        </div>
                        <div class="stat-row">
                            <span class="stat-label">体力资质</span>
                            <span class="stat-value">${Utils.formatNumber(pet.qualifications.health)}</span>
                        </div>
                        <div class="stat-row">
                            <span class="stat-label">法力资质</span>
                            <span class="stat-value">${Utils.formatNumber(pet.qualifications.mana)}</span>
                        </div>
                        <div class="stat-row">
                            <span class="stat-label">速度资质</span>
                            <span class="stat-value">${Utils.formatNumber(pet.qualifications.speed)}</span>
                        </div>
                        <div class="stat-row">
                            <span class="stat-label">成长率</span>
                            <span class="stat-value">${(pet.growthRate * 100).toFixed(2)}%</span>
                        </div>
                    </div>
                    <div class="pet-skills">
                        <div class="skills-header">
                            技能 (${pet.skills.length}/${pet.skillSlots})
                        </div>
                        <div class="skills-list">
                            ${skills.map(skill => `
                                <span class="skill-tag ${skill.rarity}" title="${skill.description || ''}">
                                    ${skill.name}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                    <div class="pet-score">
                        评分: <strong>${Utils.formatNumber(score)}</strong>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * 渲染技能书列表
 */
function renderSkillBooks() {
    const container = document.getElementById('skill-books');
    if (!container) return;
    
    // 按稀有度分组
    const grouped = {
        'super': [],
        'advanced': [],
        'normal': []
    };
    
    for (const book of GameState.skillBooks) {
        grouped[book.rarity].push(book);
    }
    
    container.innerHTML = `
        <div class="book-section">
            <h4>超级技能书 (${grouped['super'].length})</h4>
            <div class="book-list">
                ${grouped['super'].map(book => `
                    <span class="book-tag super" onclick="selectSkillBook('${book.id}')" title="${book.description}">
                        ${book.skillName}
                    </span>
                `).join('')}
            </div>
        </div>
        <div class="book-section">
            <h4>高级技能书 (${grouped['advanced'].length})</h4>
            <div class="book-list">
                ${grouped['advanced'].map(book => `
                    <span class="book-tag advanced" onclick="selectSkillBook('${book.id}')" title="${book.description}">
                        ${book.skillName}
                    </span>
                `).join('')}
            </div>
        </div>
        <div class="book-section">
            <h4>普通技能书 (${grouped['normal'].length})</h4>
            <div class="book-list">
                ${grouped['normal'].map(book => `
                    <span class="book-tag normal" onclick="selectSkillBook('${book.id}')" title="${book.description}">
                        ${book.skillName}
                    </span>
                `).join('')}
            </div>
        </div>
    `;
}

/**
 * 渲染五行说明
 */
function renderFiveElements() {
    const container = document.getElementById('five-elements-info');
    if (!container) return;
    
    const visuals = FiveElements.getElementVisuals();
    const generation = FiveElements.getGenerationDesc();
    const restriction = FiveElements.getRestrictionDesc();
    
    container.innerHTML = `
        <div class="five-elements-display">
            <div class="elements-row">
                ${FiveElements.elements.map(el => `
                    <div class="element-badge" style="background: ${visuals[el].bgColor}; color: ${visuals[el].color}">
                        ${visuals[el].icon} ${el}
                    </div>
                `).join('')}
            </div>
            <div class="relations">
                <div class="relation-group">
                    <h4>相生关系</h4>
                    <div class="relation-list">
                        ${generation.map(r => `
                            <span class="relation-item synergy">${r.from} → ${r.to}</span>
                        `).join('')}
                    </div>
                </div>
                <div class="relation-group">
                    <h4>相克关系</h4>
                    <div class="relation-list">
                        ${restriction.map(r => `
                            <span class="relation-item clash">${r.from} ✗ ${r.to}</span>
                        `).join('')}
                    </div>
                </div>
            </div>
            <div class="effect-desc">
                <p><strong>相生加成：</strong>合宠时成功率+15%，资质波动更小</p>
                <p><strong>相克减益：</strong>合宠时成功率-15%，资质波动更大</p>
            </div>
        </div>
    `;
}

/**
 * 渲染历史记录
 */
function renderHistory() {
    const container = document.getElementById('history-list');
    if (!container) return;
    
    if (GameState.history.length === 0) {
        container.innerHTML = '<p class="no-history">暂无操作记录</p>';
        return;
    }
    
    container.innerHTML = GameState.history.slice(-20).reverse().map(record => `
        <div class="history-item ${record.type}">
            <div class="history-time">${new Date(record.time).toLocaleTimeString()}</div>
            <div class="history-content">${record.message}</div>
        </div>
    `).join('');
}

/**
 * 更新统计信息
 */
function updateStats() {
    const statsContainer = document.getElementById('stats');
    if (!statsContainer) return;
    
    const totalPets = GameState.pets.length;
    const avgScore = GameState.pets.length > 0 
        ? Math.round(GameState.pets.reduce((sum, p) => sum + p.calculateScore(), 0) / totalPets)
        : 0;
    const totalBooks = GameState.skillBooks.length;
    
    statsContainer.innerHTML = `
        <div class="stat-item">
            <span class="stat-num">${totalPets}</span>
            <span class="stat-label">宠物数量</span>
        </div>
        <div class="stat-item">
            <span class="stat-num">${Utils.formatNumber(avgScore)}</span>
            <span class="stat-label">平均评分</span>
        </div>
        <div class="stat-item">
            <span class="stat-num">${totalBooks}</span>
            <span class="stat-label">技能书</span>
        </div>
    `;
}

/**
 * 切换宠物选择
 */
function togglePetSelection(index) {
    const pos = GameState.selectedPets.indexOf(index);
    
    if (pos > -1) {
        GameState.selectedPets.splice(pos, 1);
    } else if (GameState.selectedPets.length < 2) {
        GameState.selectedPets.push(index);
    }
    
    renderPetList();
    updateFusionButton();
}

/**
 * 更新合宠按钮状态
 */
function updateFusionButton() {
    const btn = document.getElementById('fusion-btn');
    if (!btn) return;
    
    btn.disabled = GameState.selectedPets.length !== 2;
    
    if (GameState.selectedPets.length === 2) {
        const pet1 = GameState.pets[GameState.selectedPets[0]];
        const pet2 = GameState.pets[GameState.selectedPets[1]];
        const relation = FiveElements.getRelation(pet1.element, pet2.element);
        
        btn.className = `fusion-btn ${relation}`;
        btn.textContent = relation === 'synergy' 
            ? '五行相生 - 合成' 
            : (relation === 'clash' ? '五行相克 - 合成' : '合成宠物');
    } else {
        btn.className = 'fusion-btn';
        btn.textContent = '选择2只宠物';
    }
}

/**
 * 执行合宠
 */
function doFusion() {
    if (GameState.selectedPets.length !== 2) return;
    
    const pet1 = GameState.pets[GameState.selectedPets[0]];
    const pet2 = GameState.pets[GameState.selectedPets[1]];
    
    const result = FusionSystem.fuse(pet1, pet2);
    
    // 添加历史记录
    addHistory('fusion', `
        合成【${pet1.name}】+【${pet2.name}】
        <br>五行：${result.details.fiveElement.description}
        <br>结果：${result.pet.name}，${result.details.skills.description}
        <br>评分：${Utils.formatNumber(result.pet.calculateScore())}
    `);
    
    // 移除原宠物，添加新宠物
    const indices = [...GameState.selectedPets].sort((a, b) => b - a);
    for (const i of indices) {
        GameState.pets.splice(i, 1);
    }
    GameState.pets.unshift(result.pet);
    
    // 如果宠物太多，移除评分最低的
    while (GameState.pets.length > 8) {
        const lowestIndex = GameState.pets.reduce((minIdx, pet, idx, arr) => 
            pet.calculateScore() < arr[minIdx].calculateScore() ? idx : minIdx, 0);
        GameState.pets.splice(lowestIndex, 1);
    }
    
    // 清空选择
    GameState.selectedPets = [];
    
    renderAll();
    showResult(result);
}

/**
 * 选择技能书
 */
function selectSkillBook(bookId) {
    const book = GameState.skillBooks.find(b => b.id === bookId);
    if (!book) return;
    
    // 显示选择宠物的对话框
    const petIndex = prompt('请输入要打书的宠物编号（1-' + GameState.pets.length + '）');
    if (!petIndex) return;
    
    const index = parseInt(petIndex) - 1;
    if (index < 0 || index >= GameState.pets.length) {
        alert('无效的宠物编号');
        return;
    }
    
    const pet = GameState.pets[index];
    const result = BookSystem.applyBook(pet, book);
    
    // 添加历史记录
    addHistory('book', `
        给【${pet.name}】打书【${book.skillName}】
        <br>结果：${result.message}
    `);
    
    if (result.success) {
        // 移除技能书
        const bookIndex = GameState.skillBooks.findIndex(b => b.id === bookId);
        GameState.skillBooks.splice(bookIndex, 1);
    }
    
    renderAll();
    showResult(result);
}

/**
 * 添加历史记录
 */
function addHistory(type, message) {
    GameState.history.push({
        type,
        time: new Date().toISOString(),
        message
    });
}

/**
 * 显示结果
 */
function showResult(result) {
    const modal = document.getElementById('result-modal');
    const content = document.getElementById('result-content');
    
    if (!modal || !content) return;
    
    if (result.success && result.pet) {
        const pet = result.pet;
        const visual = pet.getElementVisual();
        const skills = pet.getSkillDetails();
        
        content.innerHTML = `
            <div class="result-success">
                <h3>🎉 ${result.message || '操作成功！'}</h3>
                <div class="result-pet">
                    <div class="pet-header" style="background: ${visual.bgColor}">
                        <span class="pet-element">${visual.icon} ${pet.element}</span>
                        <span class="pet-name">${pet.name}</span>
                        <span class="pet-generation">第${pet.generation}代</span>
                    </div>
                    <div class="pet-skills">
                        ${skills.map(s => `<span class="skill-tag ${s.rarity}">${s.name}</span>`).join('')}
                    </div>
                    <div class="pet-stats-mini">
                        攻:${pet.qualifications.attack} | 
                        防:${pet.qualifications.defense} | 
                        体:${pet.qualifications.health} | 
                        速:${pet.qualifications.speed}
                    </div>
                </div>
                ${result.details ? `<div class="result-details">${formatDetails(result.details)}</div>` : ''}
            </div>
        `;
    } else {
        content.innerHTML = `
            <div class="result-fail">
                <h3>❌ ${result.message || '操作失败'}</h3>
                ${result.details ? `<div class="result-details">${formatDetails(result.details)}</div>` : ''}
            </div>
        `;
    }
    
    modal.classList.add('show');
}

/**
 * 格式化详情
 */
function formatDetails(details) {
    if (!details) return '';
    
    let html = '';
    
    if (details.fiveElement) {
        html += `<p class="detail-item">${details.fiveElement.description}</p>`;
    }
    if (details.skills) {
        html += `<p class="detail-item">技能：${details.skills.description}</p>`;
    }
    if (details.growthRate) {
        html += `<p class="detail-item">成长率：${details.growthRate.description}</p>`;
    }
    if (details.successRate) {
        html += `<p class="detail-item">成功率：${(details.successRate * 100).toFixed(1)}%</p>`;
    }
    
    return html;
}

/**
 * 绑定事件
 */
function bindEvents() {
    // 合宠按钮
    const fusionBtn = document.getElementById('fusion-btn');
    if (fusionBtn) {
        fusionBtn.addEventListener('click', doFusion);
    }
    
    // 生成新宠物按钮
    const generateBtn = document.getElementById('generate-pet-btn');
    if (generateBtn) {
        generateBtn.addEventListener('click', () => {
            const pet = Pet.createRandom();
            GameState.pets.push(pet);
            renderAll();
            addHistory('generate', `生成了新宠物【${pet.name}】`);
        });
    }
    
    // 关闭结果弹窗
    const modalClose = document.getElementById('modal-close');
    const modal = document.getElementById('result-modal');
    if (modalClose && modal) {
        modalClose.addEventListener('click', () => modal.classList.remove('show'));
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('show');
        });
    }
    
    // 标签切换
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.target.dataset.tab;
            
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            document.getElementById(tab)?.classList.add('active');
        });
    });
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', initGame);

// 导出全局函数
window.togglePetSelection = togglePetSelection;
window.selectSkillBook = selectSkillBook;
window.doFusion = doFusion;