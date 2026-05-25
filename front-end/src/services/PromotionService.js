// front-end\src\services\PromotionService.js
import axios from 'axios';
import { PromotionModel } from '../models/PromotionModel';
import { API_CONFIG } from '../constant/ApiConfig';

export const PromotionService = {
  async getPromotions(params = {}) {
    const response = await axios.get(API_CONFIG.PROMOTION.LIST, {
      params: {
        show_in_customer_app: 1, 
        ...params,               
      },
    });
    const { data, pagination } = response.data;

    return {
      promotions: Array.isArray(data)
        ? data.map(item => new PromotionModel(item))
        : [],
      pagination,
    };
  },
};