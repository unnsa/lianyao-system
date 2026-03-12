/**
 * 宠物类模块
 * 定义宠物属性和方法
 */

class Pet {
    /**
     * 创建宠物实例
     * @param {object} options - 宠物属性
     */
    constructor(options = {}) {
        this.id = options.id || Utils.generateId();
        this.name = options.name || this.generateRandomName();
        this.level = options.level || 1;
        this.element = options.element || FiveElements.getRandomElement();
        
        // 技能系统
        this.skills = options.skills || [];
        this.skillSlots = options.skillSlots || 4;
        
        // 资质系统
        this.qualifications = options.qualifications || this.generateRandomQualifications();
        
        // 成长率
        this.growthRate = options.growthRate || this.generateRandomGrowthRate();
        
        // 元数据
        this.createdAt = options.createdAt || new Date().toISOString();
        this.generation = options.generation || 1; // 第几代宠物
    }

    /**
     * 生成随机名字
     * @returns {string} 随机名字
     */
    generateRandomName() {
        const prefixes = ['小', '大', '金', '银', '紫', '灵', '神', '仙', '魔', '圣'];
        const names = ['龙', '虎', '凤', '麟', '狮', '象', '狼', '狐', '蛇', '龟', 
                       '鹤', '鹿', '熊', '鹰', '豹', '猫', '兔', '鼠', '猴', '猪'];
        const suffix = ['', '王', '皇', '尊', '帝', '神', '仙', '圣'];
        
        const prefix = Math.random() > 0.5 ? prefixes[Math.floor(Math.random() * prefixes.length)] : '';
        const name = names[Math.floor(Math.random() * names.length)];
        const suf = Math.random() > 0.7 ? suffix[Math.floor(Math.random() * suffix.length)] : '';
        
        return prefix + name + suf;
    }

    /**
     * 生成随机资质
     * @returns {object} 资质对象
     */
    generateRandomQualifications() {
        const config = window.GameConfig?.pet?.qualificationRange || {
            attack: [800, 1600],
            defense: [800, 1600],
            health: [2000, 5000],
            mana: [1500, 3000],
            speed: [800, 1500]
        };

        return {
            attack: Utils.randomInt(config.attack[0], config.attack[1]),
            defense: Utils.randomInt(config.defense[0], config.defense[1]),
            health: Utils.randomInt(config.health[0], config.health[1]),
            mana: Utils.randomInt(config.mana[0], config.mana[1]),
            speed: Utils.randomInt(config.speed[0], config.speed[1])
        };
    }

    /**
     * 生成随机成长率
     * @returns {number} 成长率
     */
    generateRandomGrowthRate() {
        const range = window.GameConfig?.pet?.growthRateRange || [1.100, 1.300];
        return Utils.randomFloat(range[0], range[1], 3);
    }

    /**
     * 获取技能详情
     * @returns {Array} 技能详情数组
     */
    getSkillDetails() {
        return this.skills.map(skillId => {
            const skill = SkillSystem.getSkillById(skillId);
            return skill || { id: skillId, name: '未知技能', rarity: 'normal' };
        });
    }

    /**
     * 添加技能
     * @param {number} skillId - 技能ID
     * @returns {boolean} 是否成功添加
     */
    addSkill(skillId) {
        if (this.skills.length >= this.skillSlots) {
            return false;
        }
        if (this.skills.includes(skillId)) {
            return false;
        }
        this.skills.push(skillId);
        return true;
    }

    /**
     * 移除技能
     * @param {number} skillId - 技能ID
     * @returns {boolean} 是否成功移除
     */
    removeSkill(skillId) {
        const index = this.skills.indexOf(skillId);
        if (index > -1) {
            this.skills.splice(index, 1);
            return true;
        }
        return false;
    }

    /**
     * 替换技能
     * @param {number} oldSkillId - 旧技能ID
     * @param {number} newSkillId - 新技能ID
     * @returns {boolean} 是否成功替换
     */
    replaceSkill(oldSkillId, newSkillId) {
        const index = this.skills.indexOf(oldSkillId);
        if (index > -1) {
            this.skills[index] = newSkillId;
            return true;
        }
        return false;
    }

    /**
     * 计算总评分
     * @returns {number} 总评分
     */
    calculateScore() {
        // 技能评分
        const skillScore = this.skills.reduce((sum, skillId) => {
            const skill = SkillSystem.getSkillById(skillId);
            if (!skill) return sum;
            const rarityMultiplier = {
                'normal': 1,
                'advanced': 3,
                'super': 10
            };
            return sum + (skill.weight * rarityMultiplier[skill.rarity]);
        }, 0);

        // 资质评分
        const qualScore = (
            this.qualifications.attack + 
            this.qualifications.defense + 
            this.qualifications.health / 3 + 
            this.qualifications.mana / 2 + 
            this.qualifications.speed
        ) / 5;

        // 成长率评分
        const growthScore = (this.growthRate - 1.1) * 1000;

        return Math.round(skillScore + qualScore * 0.5 + growthScore * 10);
    }

    /**
     * 获取五行视觉效果
     * @returns {object} 视觉属性
     */
    getElementVisual() {
        return FiveElements.getElementVisuals()[this.element] || {
            color: '#333',
            icon: '❓',
            bgColor: '#f5f5f5'
        };
    }

    /**
     * 序列化为JSON
     * @returns {object} JSON对象
     */
    toJSON() {
        return {
            id: this.id,
            name: this.name,
            level: this.level,
            element: this.element,
            skills: this.skills,
            skillSlots: this.skillSlots,
            qualifications: this.qualifications,
            growthRate: this.growthRate,
            createdAt: this.createdAt,
            generation: this.generation,
            score: this.calculateScore()
        };
    }

    /**
     * 从JSON创建宠物实例
     * @param {object} json - JSON对象
     * @returns {Pet} 宠物实例
     */
    static fromJSON(json) {
        return new Pet(json);
    }

    /**
     * 创建随机宠物
     * @param {number} skillCount - 技能数量
     * @param {number} generation - 代数
     * @returns {Pet} 宠物实例
     */
    static createRandom(skillCount = null, generation = 1) {
        const config = window.GameConfig?.pet || {};
        const minSkills = config.minSkills || 1;
        const maxSkills = config.maxSkills || 12;
        const count = skillCount || Utils.randomInt(minSkills, Math.min(minSkills + 2, maxSkills));
        
        const skills = SkillSystem.generateRandomSkills(count);
        const skillSlots = Math.max(count, config.baseSkillSlots || 4);

        return new Pet({
            skills,
            skillSlots,
            generation
        });
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Pet;
}