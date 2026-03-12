/**
 * 打书系统模块
 * 实现给宠物打技能书的逻辑
 */

const BookSystem = {
    // 配置引用
    config: null,

    /**
     * 初始化打书系统
     * @param {object} config - 配置对象
     */
    init(config) {
        this.config = config?.book || {};
    },

    /**
     * 给宠物打书
     * @param {Pet} pet - 宠物实例
     * @param {object} skillBook - 技能书对象
     * @returns {object} 打书结果
     */
    applyBook(pet, skillBook) {
        const skill = SkillSystem.getSkillById(skillBook.skillId);
        if (!skill) {
            return {
                success: false,
                message: '技能书无效',
                pet: pet
            };
        }

        // 检查是否已有该技能
        if (pet.skills.includes(skillBook.skillId)) {
            return {
                success: false,
                message: `宠物已拥有技能【${skill.name}】，无法重复打书`,
                pet: pet
            };
        }

        // 计算成功率
        const successRate = this.calculateSuccessRate(pet, skill);
        
        // 计算覆盖/新增概率
        const coverVsNew = this.calculateCoverVsNewRate(pet, skill);

        // 执行打书
        const result = this.executeBookApplication(pet, skill, successRate, coverVsNew);
        
        return result;
    },

    /**
     * 计算打书成功率
     * @param {Pet} pet - 宠物实例
     * @param {object} skill - 技能对象
     * @returns {number} 成功率 (0-1)
     */
    calculateSuccessRate(pet, skill) {
        const baseRate = this.config.baseSuccessRate || 0.8;
        const rarityModifier = this.config.rarityModifier || {
            'normal': 1.0,
            'advanced': 0.85,
            'super': 0.7
        };
        
        // 技能格子数影响：格子越多，成功率略低
        const slotModifier = 1 - (pet.skills.length / (pet.skillSlots + 5)) * 0.2;
        
        // 稀有度影响
        const rarityMult = rarityModifier[skill.rarity] || 1.0;
        
        return Utils.clamp(baseRate * rarityMult * slotModifier, 0.3, 0.95);
    },

    /**
     * 计算覆盖现有技能 vs 新增技能格的概率
     * @param {Pet} pet - 宠物实例
     * @param {object} skill - 技能对象
     * @returns {object} 概率对象
     */
    calculateCoverVsNewRate(pet, skill) {
        const baseCoverRate = this.config.coverExistingRate || 0.7;
        const baseNewRate = this.config.newSlotRate || 0.3;
        
        // 如果技能格子已满，只能覆盖
        if (pet.skills.length >= pet.skillSlots) {
            return { cover: 1.0, new: 0.0 };
        }
        
        // 技能越多，覆盖概率越高
        const currentFillRate = pet.skills.length / pet.skillSlots;
        const adjustedCoverRate = baseCoverRate + currentFillRate * 0.3;
        
        // 高级技能更可能覆盖低级技能
        let rarityBonus = 0;
        if (skill.rarity === 'advanced') rarityBonus = 0.1;
        if (skill.rarity === 'super') rarityBonus = 0.2;
        
        return {
            cover: Utils.clamp(adjustedCoverRate + rarityBonus, 0.3, 0.9),
            new: Utils.clamp(1 - adjustedCoverRate - rarityBonus, 0.1, 0.7)
        };
    },

    /**
     * 执行打书
     * @param {Pet} pet - 宠物实例
     * @param {object} skill - 技能对象
     * @param {number} successRate - 成功率
     * @param {object} coverVsNew - 覆盖/新增概率
     * @returns {object} 打书结果
     */
    executeBookApplication(pet, skill, successRate, coverVsNew) {
        // 复制宠物数据用于记录
        const originalSkills = [...pet.skills];
        
        // 判断是否成功
        if (!Utils.rollChance(successRate)) {
            return {
                success: false,
                message: '打书失败，技能书消失',
                details: {
                    successRate,
                    coverVsNew,
                    originalSkills,
                    resultSkills: [...pet.skills]
                },
                pet: pet
            };
        }

        // 打书成功，判断是覆盖还是新增
        const isNew = Utils.rollChance(coverVsNew.new) && pet.skills.length < pet.skillSlots;
        
        let replacedSkill = null;
        
        if (isNew) {
            // 新增技能格
            pet.addSkill(skill.id);
        } else {
            // 覆盖现有技能
            // 选择要覆盖的技能（优先覆盖低稀有度技能）
            replacedSkill = this.selectSkillToReplace(pet, skill);
            if (replacedSkill !== null) {
                pet.skills[pet.skills.indexOf(replacedSkill)] = skill.id;
            } else {
                pet.addSkill(skill.id);
            }
        }

        const message = replacedSkill 
            ? `成功！【${SkillSystem.getSkillById(replacedSkill)?.name || '未知'}】被替换为【${skill.name}】`
            : `成功！新增技能【${skill.name}】`;

        return {
            success: true,
            message,
            details: {
                successRate,
                coverVsNew,
                isNew,
                replacedSkill,
                addedSkill: skill.id,
                originalSkills,
                resultSkills: [...pet.skills]
            },
            pet: pet
        };
    },

    /**
     * 选择要被替换的技能
     * @param {Pet} pet - 宠物实例
     * @param {object} newSkill - 新技能
     * @returns {number|null} 被替换的技能ID
     */
    selectSkillToReplace(pet, newSkill) {
        if (pet.skills.length === 0) return null;

        // 按稀有度排序技能，优先覆盖低稀有度
        const rarityOrder = { 'normal': 1, 'advanced': 2, 'super': 3 };
        
        // 计算每个技能的"被覆盖优先级"
        const skillPriorities = pet.skills.map(skillId => {
            const skill = SkillSystem.getSkillById(skillId);
            if (!skill) return { id: skillId, priority: 0 };
            
            // 稀有度越低，越容易被覆盖
            const rarityPriority = rarityOrder[skill.rarity] || 1;
            
            // 同类型技能更容易互相覆盖
            const typeMatch = skill.type === newSkill.type ? 2 : 0;
            
            return {
                id: skillId,
                priority: rarityPriority * 10 + typeMatch + Math.random() * 5
            };
        });

        // 排序：优先级低的更容易被覆盖
        skillPriorities.sort((a, b) => a.priority - b.priority);

        // 返回优先级最低的技能
        return skillPriorities[0].id;
    },

    /**
     * 批量打书
     * @param {Pet} pet - 宠物实例
     * @param {Array} skillBooks - 技能书数组
     * @returns {object} 批量打书结果
     */
    applyMultipleBooks(pet, skillBooks) {
        const results = [];
        let currentPet = pet;
        let totalSuccess = 0;
        let totalFailed = 0;

        for (const book of skillBooks) {
            const result = this.applyBook(currentPet, book);
            results.push(result);
            
            if (result.success) {
                totalSuccess++;
            } else {
                totalFailed++;
            }
        }

        return {
            totalBooks: skillBooks.length,
            totalSuccess,
            totalFailed,
            successRate: totalSuccess / skillBooks.length,
            results,
            pet: currentPet
        };
    },

    /**
     * 模拟打书（不实际修改宠物）
     * @param {Pet} pet - 宠物实例
     * @param {object} skillBook - 技能书对象
     * @param {number} simulations - 模拟次数
     * @returns {object} 模拟结果统计
     */
    simulate(pet, skillBook, simulations = 1000) {
        const skill = SkillSystem.getSkillById(skillBook.skillId);
        const successRate = this.calculateSuccessRate(pet, skill);
        const coverVsNew = this.calculateCoverVsNewRate(pet, skill);

        let successCount = 0;
        let newSlotCount = 0;
        let replaceCount = 0;

        for (let i = 0; i < simulations; i++) {
            if (Utils.rollChance(successRate)) {
                successCount++;
                if (Utils.rollChance(coverVsNew.new) && pet.skills.length < pet.skillSlots) {
                    newSlotCount++;
                } else {
                    replaceCount++;
                }
            }
        }

        return {
            successRate: successCount / simulations,
            newSlotRate: newSlotCount / simulations,
            replaceRate: replaceCount / simulations,
            expectedSuccessRate: successRate,
            expectedNewSlotRate: coverVsNew.new,
            expectedReplaceRate: coverVsNew.cover
        };
    },

    /**
     * 获取打书建议
     * @param {Pet} pet - 宠物实例
     * @param {object} skill - 技能对象
     * @returns {object} 建议信息
     */
    getRecommendation(pet, skill) {
        const successRate = this.calculateSuccessRate(pet, skill);
        const coverVsNew = this.calculateCoverVsNewRate(pet, skill);
        
        const skillDetails = pet.getSkillDetails();
        const rarityOrder = { 'normal': 1, 'advanced': 2, 'super': 3 };
        
        // 找出可能被覆盖的技能
        const vulnerableSkills = skillDetails
            .filter(s => rarityOrder[s.rarity] <= rarityOrder[skill.rarity])
            .sort((a, b) => rarityOrder[a.rarity] - rarityOrder[b.rarity]);

        return {
            successRate: (successRate * 100).toFixed(1) + '%',
            isNewSlotAvailable: pet.skills.length < pet.skillSlots,
            newSlotProbability: (coverVsNew.new * 100).toFixed(1) + '%',
            coverProbability: (coverVsNew.cover * 100).toFixed(1) + '%',
            vulnerableSkills: vulnerableSkills.map(s => s.name),
            recommendation: this.generateRecommendationText(successRate, coverVsNew, vulnerableSkills)
        };
    },

    /**
     * 生成建议文本
     */
    generateRecommendationText(successRate, coverVsNew, vulnerableSkills) {
        let text = '';
        
        if (successRate >= 0.8) {
            text = '成功率高，建议打书。';
        } else if (successRate >= 0.6) {
            text = '成功率中等，谨慎打书。';
        } else {
            text = '成功率较低，建议先用低级技能垫书。';
        }
        
        if (vulnerableSkills.length > 0 && coverVsNew.cover > 0.5) {
            text += ` 注意：【${vulnerableSkills[0].name}】可能被覆盖。`;
        }
        
        return text;
    }
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BookSystem;
}