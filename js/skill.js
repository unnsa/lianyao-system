/**
 * 技能系统模块
 * 管理技能数据、技能抽取和技能稀有度
 */

const SkillSystem = {
    // 技能数据缓存
    skills: [],
    // 配置数据
    config: null,

    /**
     * 初始化技能系统
     * @param {Array} skillsData - 技能数据数组
     * @param {object} config - 配置对象
     */
    init(skillsData, config) {
        this.skills = skillsData;
        this.config = config;
    },

    /**
     * 根据ID获取技能
     * @param {number} id - 技能ID
     * @returns {object|null} 技能对象
     */
    getSkillById(id) {
        return this.skills.find(s => s.id === id) || null;
    },

    /**
     * 根据名称获取技能
     * @param {string} name - 技能名称
     * @returns {object|null} 技能对象
     */
    getSkillByName(name) {
        return this.skills.find(s => s.name === name) || null;
    },

    /**
     * 根据稀有度获取技能列表
     * @param {string} rarity - 稀有度：'normal' | 'advanced' | 'super'
     * @returns {Array} 技能数组
     */
    getSkillsByRarity(rarity) {
        return this.skills.filter(s => s.rarity === rarity);
    },

    /**
     * 根据类型获取技能列表
     * @param {string} type - 技能类型
     * @returns {Array} 技能数组
     */
    getSkillsByType(type) {
        return this.skills.filter(s => s.type === type);
    },

    /**
     * 随机获取一个技能（根据权重）
     * @param {string} rarityFilter - 可选的稀有度过滤
     * @returns {object} 技能对象
     */
    getRandomSkill(rarityFilter = null) {
        const pool = rarityFilter 
            ? this.getSkillsByRarity(rarityFilter) 
            : this.skills;
        
        return Utils.weightedRandom(pool, 'weight');
    },

    /**
     * 生成随机技能组合（用于创建新宠物）
     * @param {number} count - 技能数量
     * @param {number} advancedChance - 高级技能概率
     * @param {number} superChance - 超级技能概率
     * @returns {Array} 技能ID数组
     */
    generateRandomSkills(count, advancedChance = 0.2, superChance = 0.05) {
        const skills = [];
        const usedIds = new Set();

        for (let i = 0; i < count; i++) {
            // 根据稀有度概率决定抽取哪个稀有度池
            let rarity;
            const roll = Math.random();
            if (roll < superChance) {
                rarity = 'super';
            } else if (roll < superChance + advancedChance) {
                rarity = 'advanced';
            } else {
                rarity = 'normal';
            }

            // 如果该稀有度池没有技能，降级
            let pool = this.getSkillsByRarity(rarity);
            if (pool.length === 0) {
                pool = rarity === 'super' 
                    ? this.getSkillsByRarity('advanced') 
                    : (rarity === 'advanced' ? this.getSkillsByRarity('normal') : this.skills);
            }

            // 过滤已选择的技能
            pool = pool.filter(s => !usedIds.has(s.id));
            if (pool.length === 0) continue;

            const skill = Utils.weightedRandom(pool, 'weight');
            skills.push(skill);
            usedIds.add(skill.id);
        }

        return skills;
    },

    /**
     * 从父母技能池中继承技能
     * @param {Array} parent1Skills - 父母1的技能
     * @param {Array} parent2Skills - 父母2的技能
     * @param {number} targetCount - 目标技能数量
     * @param {number} inheritRate - 继承概率
     * @param {object} fiveElementModifier - 五行修正
     * @returns {Array} 继承的技能数组
     */
    inheritSkills(parent1Skills, parent2Skills, targetCount, inheritRate, fiveElementModifier = { modifier: 0 }) {
        const allSkills = [...new Set([...parent1Skills, ...parent2Skills])];
        const inheritedSkills = [];
        
        // 应用五行修正到继承概率
        const adjustedRate = Utils.clamp(inheritRate + fiveElementModifier.modifier, 0.1, 0.95);

        for (const skillId of Utils.shuffle(allSkills)) {
            if (inheritedSkills.length >= targetCount) break;
            
            if (Utils.rollChance(adjustedRate)) {
                inheritedSkills.push(skillId);
            }
        }

        return inheritedSkills;
    },

    /**
     * 获取技能稀有度显示名称
     * @param {string} rarity - 稀有度代码
     * @returns {string} 中文名称
     */
    getRarityName(rarity) {
        const names = {
            'normal': '普通',
            'advanced': '高级',
            'super': '超级'
        };
        return names[rarity] || rarity;
    },

    /**
     * 获取技能类型显示名称
     * @param {string} type - 类型代码
     * @returns {string} 中文名称
     */
    getTypeName(type) {
        const names = {
            'attack': '攻击',
            'defense': '防御',
            'recovery': '恢复',
            'magic': '法术',
            'special': '特殊'
        };
        return names[type] || type;
    },

    /**
     * 获取技能稀有度颜色
     * @param {string} rarity - 稀有度
     * @returns {string} 颜色代码
     */
    getRarityColor(rarity) {
        const colors = {
            'normal': '#808080',
            'advanced': '#4169E1',
            'super': '#FFD700'
        };
        return colors[rarity] || '#333';
    },

    /**
     * 创建技能书（用于打书系统）
     * @param {string} skillName - 技能名称
     * @returns {object} 技能书对象
     */
    createSkillBook(skillName) {
        const skill = this.getSkillByName(skillName);
        if (!skill) return null;

        return {
            id: Utils.generateId(),
            skillId: skill.id,
            skillName: skill.name,
            rarity: skill.rarity,
            description: skill.description,
            createdAt: new Date().toISOString()
        };
    },

    /**
     * 获取所有技能名称列表
     * @returns {Array} 技能名称数组
     */
    getAllSkillNames() {
        return this.skills.map(s => s.name);
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SkillSystem;
}