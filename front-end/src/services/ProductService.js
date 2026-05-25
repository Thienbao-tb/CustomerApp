import { ProductListResponse, Product } from '../models/ProductModel';
import { API_CONFIG, X_API_KEY } from '../constant/ApiConfig'; 

class ProductService {
  /**
   * Lấy sản phẩm theo danh mục - USING OFFSET
   * 
   * API Parameters:
   * - limit: Số lượng records trả về mỗi trang (mặc định: 5)
   * - offset: Vị trí bắt đầu lấy dữ liệu (mặc định: 0)
   * - search: Tìm kiếm theo code hoặc name của product
   * - category_id: Lọc sản phẩm theo ID của category
   * - price_sort: Sắp xếp theo giá (asc hoặc desc)
   */
  async getProductsByCategory(categoryId, page = 1, perPage = 30, sortBy = null) {
    console.log('🌐 [SERVICE] getProductsByCategory called:', {
      categoryId,
      page,
      perPage,
      sortBy
    });
    
    try {
      // Calculate offset from page
      const offset = (page - 1) * perPage;
      
      // ✅ Tạo params object
      const params = {
        offset: offset,
        limit: perPage,
        category_id: categoryId,
      };
      
      // Add price sort if specified
      if (sortBy === 'price_asc') {
        params.price_sort = 'asc';
      } else if (sortBy === 'price_desc') {
        params.price_sort = 'desc';
      }

      // ✅ Sử dụng API_CONFIG.PRODUCT.LIST
      const url = API_CONFIG.PRODUCT.LIST(params);
      console.log('🌐 [SERVICE] Full URL:', url);
      console.log('🌐 [SERVICE] Params:', {
        page: page,
        offset: offset,
        limit: perPage,
        category_id: categoryId,
        price_sort: sortBy
      });
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-API-KEY': X_API_KEY,
        },
      });

      console.log('📡 [SERVICE] Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ [SERVICE] Error response:', errorData);
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      console.log('📦 [SERVICE] ===== API RESPONSE =====');
      console.log('📦 [SERVICE] Requested offset:', offset, '(page', page + ')');
      console.log('📦 [SERVICE] Response offset:', data.pagination?.offset);
      console.log('📦 [SERVICE] Data length:', data.data?.length || 0);
      console.log('📦 [SERVICE] Pagination:', JSON.stringify(data.pagination, null, 2));
      console.log('📦 [SERVICE] ===========================');
      
      if (data.status !== 'success') {
        console.error('❌ [SERVICE] API returned error status:', data.status);
        throw new Error(data.message || 'API returned error status');
      }

      const productListResponse = new ProductListResponse(data);
      
      // Calculate current_page from offset
      const calculatedPage = Math.floor(data.pagination.offset / perPage) + 1;
      productListResponse.pagination.current_page = calculatedPage;
      
      // Recalculate has_next, has_prev
      const totalPages = productListResponse.pagination.total_pages;
      productListResponse.pagination.has_next = calculatedPage < totalPages;
      productListResponse.pagination.has_prev = calculatedPage > 1;
      
      console.log('✅ [SERVICE] Fixed pagination:', {
        offset: data.pagination.offset,
        calculated_page: calculatedPage,
        total_pages: totalPages,
        has_next: productListResponse.pagination.has_next,
      });

      return productListResponse;
    } catch (error) {
      console.error('💥 [SERVICE] Error:', error);
      throw error;
    }
  }

  /**
   * Lấy danh sách sản phẩm với pagination và filter
   */
  async getProducts(params = {}) {
    try {
      console.log('🌐 [SERVICE] getProducts called:', params);
      
      // Calculate offset from page
      const page = params.page || 1;
      const perPage = params.perPage || 30;
      const offset = (page - 1) * perPage;
      
      // ✅ Tạo query params object
      const queryParams = {
        offset: offset,
        limit: perPage,
      };
      
      // Search
      if (params.search && params.search.trim()) {
        queryParams.search = params.search.trim();
      }
      
      // Filters
      if (params.categoryId) {
        queryParams.category_id = params.categoryId;
      }
      if (params.brand) {
        queryParams.brand = params.brand;
      }
      if (params.groupId) {
        queryParams.group_id = params.groupId;
      }
      if (params.type) {
        queryParams.type = params.type;
      }
      
      // Price sort
      if (params.sortBy === 'price_asc') {
        queryParams.price_sort = 'asc';
      } else if (params.sortBy === 'price_desc') {
        queryParams.price_sort = 'desc';
      }

      // ✅ Sử dụng API_CONFIG.PRODUCT.LIST
      const url = API_CONFIG.PRODUCT.LIST(queryParams);
      console.log('🌐 [SERVICE] Full URL:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-API-KEY': X_API_KEY,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.status !== 'success') {
        throw new Error(data.message || 'API returned error status');
      }

      const productListResponse = new ProductListResponse(data);
      
      // Fix current_page from offset
      const calculatedPage = Math.floor(data.pagination.offset / perPage) + 1;
      productListResponse.pagination.current_page = calculatedPage;
      productListResponse.pagination.has_next = calculatedPage < productListResponse.pagination.total_pages;
      productListResponse.pagination.has_prev = calculatedPage > 1;

      return productListResponse;
    } catch (error) {
      console.error('💥 [SERVICE] Error:', error);
      throw error;
    }
  }

  /**
   * Tìm kiếm sản phẩm
   */
  async searchProducts(searchTerm, page = 1, perPage = 30) {
    return this.getProducts({
      search: searchTerm,
      page: page,
      perPage: perPage,
    });
  }

  /**
   * Lấy chi tiết sản phẩm theo ID
   */
  async getProductById(id) {
    try {
      // ✅ Sử dụng API_CONFIG.PRODUCT.DETAIL
      const url = API_CONFIG.PRODUCT.DETAIL(id);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-API-KEY': X_API_KEY,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.status === 'success' && data.data) {
        return new Product(data.data);
      }
      
      return new Product(data);
    } catch (error) {
      console.error('💥 [SERVICE] Error fetching product detail:', error);
      throw error;
    }
  }
}

export default new ProductService();