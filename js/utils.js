/**
 * 工具函数模块
 * 提供随机数生成、概率计算等通用功能
 */

const Utils = {
    /**
     * 生成指定范围内的随机整数
     * @param {number} min - 最小值
     * @param {number} max - 最大值
     * @returns {number} 随机整数
     */
    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    /**
     * 生成指定范围内的随机浮点数
     * @param {number} min - 最小值
     * @param {number} max - 最大值
     * @param {number} decimals - 小数位数
     * @returns {number} 随机浮点数
     */
    randomFloat(min, max, decimals = 3) {
        const value = Math.random() * (max - min) + min;
        return parseFloat(value.toFixed(decimals));
    },

    /**
     * 根据概率判断是否成功
     * @param {number} probability - 成功概率 (0-1)
     * @returns {boolean} 是否成功
     */
    rollChance(probability) {
        return Math.random() < probability;
    },

    /**
     * 根据权重随机选择
     * @param {Array} items - 物品数组
     * @param {string|Function} weightKey - 权重属性名或获取权重的函数
     * @returns {*} 选中的物品
     */
    weightedRandom(items, weightKey) {
        const getWeight = typeof weightKey === 'function' 
            ? weightKey 
            : item => item[weightKey];
        
        const totalWeight = items.reduce((sum, item) => sum + getWeight(item), 0);
        let random = Math.random() * totalWeight;
        
        for (const item of items) {
            random -= getWeight(item);
            if (random <= 0) {
                return item;
            }
        }
        
        return items[items.length - 1];
    },

    /**
     * 数组洗牌（Fisher-Yates算法）
     * @param {Array} array - 原数组
     * @returns {Array} 洗牌后的新数组
     */
    shuffle(array) {
        const result = [...array];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    },

    /**
     * 从数组中随机选择n个不重复的元素
     * @param {Array} array - 原数组
     * @param {number} count - 选择数量
     * @returns {Array} 选中的元素数组
     */
    randomSelect(array, count) {
        const shuffled = this.shuffle(array);
        return shuffled.slice(0, Math.min(count, array.length));
    },

    /**
     * 数值限制在范围内
     * @param {number} value - 数值
     * @param {number} min - 最小值
     * @param {number} max - 最大值
     * @returns {number} 限制后的值
     */
    clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    },

    /**
     * 生成唯一ID
     * @returns {string} 唯一ID
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    /**
     * 格式化数字为千分位
     * @param {number} num - 数字
     * @returns {string} 格式化后的字符串
     */
    formatNumber(num) {
        return num.toLocaleString('zh-CN');
    },

    /**
     * 深拷贝对象
     * @param {*} obj - 原对象
     * @returns {*} 拷贝后的对象
     */
    deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    },

    /**
     * 计算百分比
     * @param {number} value - 数值
     * @param {number} total - 总数
     * @param {number} decimals - 小数位数
     * @returns {string} 百分比字符串
     */
    percentage(value, total, decimals = 1) {
        if (total === 0) return '0%';
        const pct = (value / total * 100).toFixed(decimals);
        return `${pct}%`;
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Utils;
}