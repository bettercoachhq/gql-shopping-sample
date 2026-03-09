import { Service } from 'typedi'
import type {
  CategoriesOpsResponse,
  Category,
  CategoryFields,
  CategoryProductsResponse,
  FavouriteProductsResponse,
  HomeAdProductWithActiveFlag,
  HomeAdProductsResponse,
  ParentCategory,
  Product,
  ProductViewResponse,
  ProductsResponse,
  Review,
  ReviewProductImage,
  ReviewProductImagesResponse,
  ReviewsListResponse,
  ShopProductsResponse,
  TypeProductsResponse,
} from '../domain/product/Product'
import type {
  CategoryDTO,
  CategoryProductsFiltersDTO,
  FavouriteProductsDTO,
  HomeAdFiltersDTO,
  ProductPayload,
  ProductReviewsPayload,
  ProductViewFilter,
  ProductsFilter,
  ProductsTypeFiltersDTO,
  ReviewProductImageDTO,
  UpdateProductPayload,
} from '../domain/product/dto'
import type { ProductRepository } from '../repositories/ProductRepository'
import type { role } from '../types/enums'

@Service()
export class ProductService {
  constructor(private productRepository: ProductRepository) {}

  async getCategories(
    parentCategoryId: string,
    isAdmin: boolean,
  ): Promise<Category[]> {
    return await this.productRepository.getCategories(parentCategoryId, isAdmin)
  }

  async getMainCategories(
    sell: boolean,
    isAdmin?: boolean,
  ): Promise<ParentCategory[]> {
    return await this.productRepository.getMainCategories(sell, isAdmin)
  }

  async createParentCategory(name: string, image: string): Promise<ParentCategory> {
    return await this.productRepository.createParentCategory(name, image)
  }

  async toggleParentCategoryLive(id: string): Promise<ParentCategory> {
    return await this.productRepository.toggleParentCategoryLive(id)
  }

  async toggleCategoryLive(id: string): Promise<Category> {
    return await this.productRepository.toggleCategoryLive(id)
  }

  async deleteParentCategory(id: string): Promise<ParentCategory> {
    return await this.productRepository.deleteParentCategory(id)
  }

  async deleteCategory(id: string): Promise<Category> {
    return await this.productRepository.deleteCategory(id)
  }

  async postProduct(payload: ProductPayload, shopId: string): Promise<Product> {
    return await this.productRepository.postProduct(payload, shopId)
  }

  async updateParentCategoryBrands(
    id: string,
    brands: string[],
  ): Promise<ParentCategory> {
    return await this.productRepository.updateParentCategoryBrands(id, brands)
  }

  async updateParentCategoryColors(
    id: string,
    colors: string[],
  ): Promise<ParentCategory> {
    return await this.productRepository.updateParentCategoryColors(id, colors)
  }

  async getLandingProducts(
    cursor: string | null | undefined,
    userId?: string,
  ): Promise<ProductsResponse> {
    return await this.productRepository.getLandingProducts(cursor, userId)
  }

  async approveProduct(productId: string): Promise<Product> {
    return await this.productRepository.approveProduct(productId)
  }

  async addHomeAdProduct(productId: string): Promise<Product> {
    return await this.productRepository.addHomeAdProduct(productId)
  }

  async activateHomeAdProduct(productId: string): Promise<string> {
    return await this.productRepository.activateHomeAdProduct(productId)
  }

  async getHomeAdProduct(): Promise<Product | null> {
    return await this.productRepository.getHomeAdProduct()
  }

  async deleteHomeAdProduct(adId: string): Promise<HomeAdProductWithActiveFlag> {
    return await this.productRepository.deleteHomeAdProduct(adId)
  }

  async getAllHomeAdProduct(
    filters: HomeAdFiltersDTO,
  ): Promise<HomeAdProductsResponse | null> {
    return await this.productRepository.getAllHomeAdProduct(filters)
  }

  async getProductBySlug(slug: string, userId?: string): Promise<Product> {
    return await this.productRepository.getProductBySlug(slug, userId)
  }

  async addProductReview(
    payload: ProductReviewsPayload,
    user: string,
  ): Promise<Review> {
    return await this.productRepository.addProductReview(payload, user)
  }

  async getProductReviews(
    productId: string,
    endCursor?: string | null,
  ): Promise<ReviewsListResponse | null> {
    return await this.productRepository.getProductReviews(productId, endCursor)
  }

  async likeReview(reviewId: string, userId: string): Promise<Review> {
    return await this.productRepository.likeReview(reviewId, userId)
  }

  async dislikeReview(reviewId: string, userId: string): Promise<Review> {
    return await this.productRepository.dislikeReview(reviewId, userId)
  }

  async getUsersProducts(shopId: string): Promise<Product[] | null> {
    return await this.productRepository.getUsersProducts(shopId)
  }

  async getProductReviewImages(
    productId: string,
    cursor: string,
  ): Promise<ReviewProductImagesResponse | null> {
    return await this.productRepository.getProductReviewImages(productId, cursor)
  }

  async addProductReviewImages(
    payload: ReviewProductImageDTO,
  ): Promise<ReviewProductImage> {
    return await this.productRepository.addProductReviewImages(payload)
  }

  async searchHomeProducts(search: string): Promise<Product[] | null> {
    return await this.productRepository.searchHomeProducts(search)
  }

  async addProductToFavsList(
    payload: FavouriteProductsDTO,
  ): Promise<Product | null> {
    return await this.productRepository.addProductToFavsList(payload)
  }

  async isAddedToFavList(product: string, userId?: string): Promise<boolean> {
    return await this.productRepository.isAddedToFavList(product, userId)
  }

  async getMyShopProducts({
    shopId,
    cursor,
    productId,
    query,
    sortValue,
    status,
    userId,
  }: {
    shopId?: string
    cursor?: string
    productId?: string
    query?: string
    sortValue?: string
    status?: string
    userId?: string
  }): Promise<ShopProductsResponse | null> {
    return await this.productRepository.getMyShopProducts({
      sortValue,
      shopId,
      cursor,
      productId,
      query,
      status,
      userId,
    })
  }

  async getMyFavouritesProducts(
    userId: string,
    cursor?: string,
    query?: string,
  ): Promise<FavouriteProductsResponse | null> {
    return await this.productRepository.getMyFavouritesProducts(
      userId,
      cursor,
      query,
    )
  }

  async getParentCategoryProducts(
    categories: string[],
    cursor?: string,
  ): Promise<ProductsResponse | null> {
    return await this.productRepository.getParentCategoryProducts(categories, cursor)
  }

  async getRelatedProducts(
    type: string,
    productId: string,
    cursor?: string,
    shopId?: string,
  ): Promise<ProductsResponse | null> {
    return await this.productRepository.getRelatedProducts(
      type,
      productId,
      cursor,
      shopId,
    )
  }

  async fetchSpecificCategoryProducts(
    category: string,
    cursor?: string,
    filters?: CategoryProductsFiltersDTO,
    userId?: string,
  ): Promise<CategoryProductsResponse | null> {
    return await this.productRepository.fetchSpecificCategoryProducts(
      category,
      cursor,
      filters,
      userId,
    )
  }

  async updateProduct(payload: UpdateProductPayload): Promise<Product> {
    return await this.productRepository.updateProduct(payload)
  }

  async deleteProduct(productId: string): Promise<Product> {
    return await this.productRepository.deleteProduct(productId)
  }

  async toggleProductStock(productId: string): Promise<Product> {
    return await this.productRepository.toggleProductStock(productId)
  }

  async getAllProducts(filters: ProductsFilter): Promise<ProductsResponse | null> {
    return await this.productRepository.getAllProducts(filters)
  }

  async createCategory(
    name: string,
    image: string,
    parentCategory: string,
    type: string,
  ): Promise<Category> {
    return await this.productRepository.createCategory(
      name,
      image,
      parentCategory,
      type,
    )
  }

  async updateCategoryFields(payload: CategoryDTO): Promise<Category> {
    return await this.productRepository.updateCategoryFields(payload)
  }

  async getCategoryFields(
    categoryId: string,
    userRoles: role[] | undefined,
  ): Promise<CategoryFields[]> {
    return await this.productRepository.getCategoryFields(categoryId, userRoles)
  }

  async deleteCategoryFields(name: string, categoryId: string): Promise<string> {
    return await this.productRepository.deleteCategoryFields(name, categoryId)
  }

  async toggleCategoryFieldLive(name: string, categoryId: string): Promise<string> {
    return await this.productRepository.toggleCategoryFieldLive(name, categoryId)
  }

  async getCategoryFieldsByName(
    name: string,
    categoryId: string,
  ): Promise<CategoryFields> {
    return await this.productRepository.getCategoryFieldsByName(name, categoryId)
  }

  async getOpsCategories(
    parentCategoryId: string,
    categoryName?: string,
  ): Promise<CategoriesOpsResponse> {
    return await this.productRepository.getOpsCategories(
      parentCategoryId,
      categoryName,
    )
  }
  async viewProduct(productId: string, viewerId?: string): Promise<string> {
    return await this.productRepository.viewProduct(productId, viewerId)
  }

  async getSpecificTypeProducts(
    type: string,
    cursor?: string,
    filters?: ProductsTypeFiltersDTO,
    userId?: string,
  ): Promise<TypeProductsResponse | null> {
    return await this.productRepository.getSpecificTypeProducts(
      type,
      cursor,
      filters,
      userId,
    )
  }

  async flagProduct(
    productId: string,
    userId: string,
    reason: string,
    message?: string,
  ): Promise<string> {
    return await this.productRepository.flagProduct(
      productId,
      userId,
      reason,
      message,
    )
  }

  async getProductViews(
    productId: string,
    filter?: ProductViewFilter,
  ): Promise<ProductViewResponse> {
    return await this.productRepository.getProductViews(productId, filter)
  }

  // Other service methods...
}
