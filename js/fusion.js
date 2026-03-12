/**
 * 合宠系统模块
 * 实现两只宠物合成的核心逻辑
 */

const FusionSystem = {
    // 配置引用
    config: null,

    /**
     * 初始化合宠系统
     * @param {object} config - 配置对象
     */
    init(config) {
        this.config = config?.fusion || {};
    },

    /**
     * 合成两只宠物
     * @param {Pet} parent1 - 父母1
     * @param {Pet} parent2 - 父母2
     * @returns {object} 合成结果
     */
    fuse(parent1, parent2) {
        // 计算五行关系
        const fiveElementResult = FiveElements.calculateModifier(
            parent1.element,
            parent2.element,
            this.config.skillInheritBaseRate || 0.6,
            this.config.fiveElements?.synergyBonus || 0.15,
            this.config.fiveElements?.clashPenalty || 0.15
        );

        // 继承技能
        const skillResult = this.inheritSkills(parent1, parent2, fiveElementResult);

        // 计算资质
        const qualificationResult = this.calculateQualifications(parent1, parent2, fiveElementResult);

        // 计算成长率
        const growthResult = this.calculateGrowthRate(parent1, parent2, fiveElementResult);

        // 确定技能格子数
        const skillSlots = this.calculateSkillSlots(parent1, parent2, fiveElementResult);

        // 确定五行（继承更有可能，或随机）
        const newElement = this.determineElement(parent1, parent2, fiveElementResult);

        // 创建新宠物
        const newPet = new Pet({
            skills: skillResult.skills,
            skillSlots: skillSlots,
            qualifications: qualificationResult.qualifications,
            growthRate: growthResult.growthRate,
            element: newElement,
            generation: Math.max(parent1.generation, parent2.generation) + 1
        });

        return {
            success: true,
            pet: newPet,
            details: {
                fiveElement: fiveElementResult,
                skills: skillResult,
                qualifications: qualificationResult,
                growthRate: growthResult,
                skillSlots: {
                    count: skillSlots,
                    description: `技能格子数：${skillSlots}格`
                }
            }
        };
    },

    /**
     * 继承技能
     * @param {Pet} parent1 - 父母1
     * @param {Pet} parent2 - 父母2
     * @param {object} fiveElementModifier - 五行修正
     * @returns {object} 技能继承结果
     */
    inheritSkills(parent1, parent2, fiveElementModifier) {
        const allParentSkills = [...new Set([...parent1.skills, ...parent2.skills])];
        
        // 计算目标技能数量范围
        const minSkills = Math.min(parent1.skills.length, parent2.skills.length);
        const maxSkills = parent1.skills.length + parent2.skills.length;
        
        // 五行相生可能增加技能数量，相克可能减少
        let targetCount = Utils.randomInt(minSkills, Math.min(maxSkills, 12));
        if (fiveElementModifier.relation === 'synergy') {
            targetCount = Math.min(targetCount + Utils.randomInt(0, 2), 12);
        } else if (fiveElementModifier.relation === 'clash') {
            targetCount = Math.max(targetCount - Utils.randomInt(0, 1), 1);
        }

        // 继承技能
        const inheritedSkills = [];
        const adjustedRate = Utils.clamp(
            (this.config.skillInheritBaseRate || 0.6) + fiveElementModifier.modifier,
            0.2,
            0.9
        );

        // 打乱所有父母技能，随机继承
        const shuffledSkills = Utils.shuffle(allParentSkills);
        for (const skillId of shuffledSkills) {
            if (inheritedSkills.length >= targetCount) break;
            
            // 每个技能有概率被继承
            if (Utils.rollChance(adjustedRate)) {
                inheritedSkills.push(skillId);
            }
        }

        // 如果继承的技能太少，可能获得新技能
        const minFinalSkills = Math.max(1, Math.floor((parent1.skills.length + parent2.skills.length) / 3));
        while (inheritedSkills.length < minFinalSkills && inheritedSkills.length < targetCount) {
            // 有小概率获得新技能
            if (Utils.rollChance(0.3)) {
                const newSkill = SkillSystem.getRandomSkill();
                if (!inheritedSkills.includes(newSkill.id)) {
                    inheritedSkills.push(newSkill.id);
                }
            } else {
                // 强制继承一个父母技能
                const remainingSkills = shuffledSkills.filter(s => !inheritedSkills.includes(s));
                if (remainingSkills.length > 0) {
                    inheritedSkills.push(remainingSkills[0]);
                }
            }
        }

        return {
            skills: inheritedSkills,
            originalCount: allParentSkills.length,
            inheritedCount: inheritedSkills.length,
            rate: adjustedRate,
            description: `从${allParentSkills.length}个技能中继承了${inheritedSkills.length}个`
        };
    },

    /**
     * 计算新宠物资质
     * @param {Pet} parent1 - 父母1
     * @param {Pet} parent2 - 父母2
     * @param {object} fiveElementModifier - 五行修正
     * @returns {object} 资质计算结果
     */
    calculateQualifications(parent1, parent2, fiveElementModifier) {
        const variance = this.config.qualificationVariance || 0.1;
        const qualifications = {};
        const details = [];

        const qualTypes = ['attack', 'defense', 'health', 'mana', 'speed'];
        
        for (const type of qualTypes) {
            // 取父母资质的平均值作为基准
            const base = (parent1.qualifications[type] + parent2.qualifications[type]) / 2;
            
            // 根据五行关系调整波动范围
            let varianceMultiplier = 1;
            if (fiveElementModifier.relation === 'synergy') {
                varianceMultiplier = 0.7; // 相生时波动小，更容易出高资质
            } else if (fiveElementModifier.relation === 'clash') {
                varianceMultiplier = 1.5; // 相克时波动大，可能出低资质
            }
            
            // 在基准值附近波动
            const minVal = Math.max(100, base * (1 - variance * varianceMultiplier));
            const maxVal = base * (1 + variance * varianceMultiplier * 0.5); // 向上波动幅度小于向下
            
            qualifications[type] = Utils.randomInt(Math.floor(minVal), Math.floor(maxVal));
            
            details.push({
                type,
                parent1: parent1.qualifications[type],
                parent2: parent2.qualifications[type],
                base,
                result: qualifications[type]
            });
        }

        return {
            qualifications,
            details,
            description: `资质基于父母平均值浮动生成`
        };
    },

    /**
     * 计算新宠物成长率
     * @param {Pet} parent1 - 父母1
     * @param {Pet} parent2 - 父母2
     * @param {object} fiveElementModifier - 五行修正
     * @returns {object} 成长率计算结果
     */
    calculateGrowthRate(parent1, parent2, fiveElementModifier) {
        const variance = this.config.growthRateVariance || 0.05;
        
        // 取父母成长率的平均值作为基准
        const base = (parent1.growthRate + parent2.growthRate) / 2;
        
        // 根据五行关系调整
        let modifier = 0;
        if (fiveElementModifier.relation === 'synergy') {
            modifier = Utils.randomFloat(0, variance); // 相生偏向更高
        } else if (fiveElementModifier.relation === 'clash') {
            modifier = Utils.randomFloat(-variance, 0); // 相克偏向更低
        } else {
            modifier = Utils.randomFloat(-variance * 0.5, variance * 0.5);
        }
        
        const growthRate = Utils.clamp(base + modifier, 1.100, 1.300);

        return {
            growthRate,
            parent1: parent1.growthRate,
            parent2: parent2.growthRate,
            base,
            modifier,
            description: `成长率 ${(growthRate * 100).toFixed(2)}%`
        };
    },

    /**
     * 计算技能格子数
     * @param {Pet} parent1 - 父母1
     * @param {Pet} parent2 - 父母2
     * @param {object} fiveElementModifier - 五行修正
     * @returns {number} 技能格子数
     */
    calculateSkillSlots(parent1, parent2, fiveElementModifier) {
        // 取父母格子数的平均或最大值
        const avgSlots = Math.floor((parent1.skillSlots + parent2.skillSlots) / 2);
        const maxParentSlots = Math.max(parent1.skillSlots, parent2.skillSlots);
        
        // 基础格子数
        let slots = Utils.randomInt(avgSlots, maxParentSlots);
        
        // 五行影响
        if (fiveElementModifier.relation === 'synergy') {
            slots = Math.min(slots + Utils.randomInt(0, 1), 12);
        } else if (fiveElementModifier.relation === 'clash') {
            slots = Math.max(slots - Utils.randomInt(0, 1), 4);
        }
        
        return Utils.clamp(slots, 4, 12);
    },

    /**
     * 确定新宠物五行
     * @param {Pet} parent1 - 父母1
     * @param {Pet} parent2 - 父母2
     * @param {object} fiveElementModifier - 五行修正
     * @returns {string} 五行属性
     */
    determineElement(parent1, parent2, fiveElementModifier) {
        // 70%概率继承父母之一，30%概率随机
        if (Utils.rollChance(0.7)) {
            return Utils.rollChance(0.5) ? parent1.element : parent2.element;
        }
        
        // 如果五行相生，有更高概率继承相生结果
        if (fiveElementModifier.relation === 'synergy') {
            // 返回相生结果（例如金水 -> 水）
            if (FiveElements.generation[parent1.element] === parent2.element) {
                return parent2.element;
            } else {
                return parent1.element;
            }
        }
        
        // 随机五行
        return FiveElements.getRandomElement();
    }
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FusionSystem;
}