/**
 * 五行系统模块
 * 实现五行相生相克的概率调整机制
 */

const FiveElements = {
    // 五行元素
    elements: ['金', '木', '水', '火', '土'],
    
    // 五行相生关系：生我者为母，我生者为子
    // 金生水、水生木、木生火、火生土、土生金
    generation: {
        '金': '水',  // 金生水
        '水': '木',  // 水生木
        '木': '火',  // 木生火
        '火': '土',  // 火生土
        '土': '金'   // 土生金
    },
    
    // 五行相克关系
    // 金克木、木克土、土克水、水克火、火克金
    restriction: {
        '金': '木',  // 金克木
        '木': '土',  // 木克土
        '土': '水',  // 土克水
        '水': '火',  // 水克火
        '火': '金'   // 火克金
    },

    /**
     * 获取随机五行属性
     * @returns {string} 五行属性
     */
    getRandomElement() {
        return this.elements[Math.floor(Math.random() * this.elements.length)];
    },

    /**
     * 判断两个五行是否相生
     * @param {string} element1 - 五行1
     * @param {string} element2 - 五行2
     * @returns {boolean} 是否相生
     */
    isSynergy(element1, element2) {
        // element1生element2 或 element2生element1
        return this.generation[element1] === element2 || 
               this.generation[element2] === element1;
    },

    /**
     * 判断两个五行是否相克
     * @param {string} element1 - 五行1
     * @param {string} element2 - 五行2
     * @returns {boolean} 是否相克
     */
    isClash(element1, element2) {
        // element1克element2 或 element2克element1
        return this.restriction[element1] === element2 || 
               this.restriction[element2] === element1;
    },

    /**
     * 获取两个五行的关系
     * @param {string} element1 - 五行1
     * @param {string} element2 - 五行2
     * @returns {string} 关系类型：'synergy' | 'clash' | 'neutral'
     */
    getRelation(element1, element2) {
        if (this.isSynergy(element1, element2)) return 'synergy';
        if (this.isClash(element1, element2)) return 'clash';
        return 'neutral';
    },

    /**
     * 计算五行对成功率的影响
     * @param {string} element1 - 五行1
     * @param {string} element2 - 五行2
     * @param {number} baseRate - 基础成功率
     * @param {number} synergyBonus - 相生加成 (默认0.15)
     * @param {number} clashPenalty - 相克减益 (默认0.15)
     * @returns {object} 包含调整后的概率和关系描述
     */
    calculateModifier(element1, element2, baseRate = 1, synergyBonus = 0.15, clashPenalty = 0.15) {
        const relation = this.getRelation(element1, element2);
        let modifier = 0;
        let description = '';

        switch (relation) {
            case 'synergy':
                modifier = synergyBonus;
                description = `五行相生(${element1}与${element2})，成功率+${(synergyBonus * 100).toFixed(0)}%`;
                break;
            case 'clash':
                modifier = -clashPenalty;
                description = `五行相克(${element1}与${element2})，成功率-${(clashPenalty * 100).toFixed(0)}%`;
                break;
            default:
                modifier = 0;
                description = `五行无特殊关系(${element1}与${element2})，无加成`;
        }

        return {
            relation,
            modifier,
            modifiedRate: baseRate + modifier,
            description
        };
    },

    /**
     * 获取五行相生描述
     * @returns {Array} 相生关系描述数组
     */
    getGenerationDesc() {
        return Object.entries(this.generation).map(([key, value]) => ({
            from: key,
            to: value,
            desc: `${key}生${value}`
        }));
    },

    /**
     * 获取五行相克描述
     * @returns {Array} 相克关系描述数组
     */
    getRestrictionDesc() {
        return Object.entries(this.restriction).map(([key, value]) => ({
            from: key,
            to: value,
            desc: `${key}克${value}`
        }));
    },

    /**
     * 获取五行图标/颜色映射
     * @returns {object} 五行视觉属性
     */
    getElementVisuals() {
        return {
            '金': { color: '#FFD700', icon: '⭐', bgColor: '#FFF8DC' },
            '木': { color: '#228B22', icon: '🌳', bgColor: '#F0FFF0' },
            '水': { color: '#1E90FF', icon: '💧', bgColor: '#F0F8FF' },
            '火': { color: '#FF4500', icon: '🔥', bgColor: '#FFF0F5' },
            '土': { color: '#8B4513', icon: '🏔️', bgColor: '#FFF8E7' }
        };
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FiveElements;
}