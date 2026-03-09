import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from 'type-graphql'
import { Comment, Post, PostListResponse } from '../domain/post/Post'
import { CreatePostPayload } from '../domain/post/dto'
import type { Shop } from '../domain/users/Shop'
import type { User } from '../domain/users/User'
import UserModel from '../entities/User'
import { PostService } from '../services/PostService'
import { UserService } from '../services/UserService'
import type ShopiContext from '../types/context'
import { decodeAccessToken } from '../utils/Auth'
import { Container } from '../utils/DIContainer'
import { handleErrorResponse } from '../utils/graphql'

@Resolver(Post)
export class PostResolver {
  private postService = Container.get(PostService)
  private userService = Container.get(UserService)

  @Query(() => PostListResponse)
  async getPosts(
    @Ctx() { authorization }: ShopiContext,
    @Arg('cursor', { nullable: true }) cursor?: string,
    @Arg('shopId', { nullable: true }) shopId?: string,
    @Arg('admin', { nullable: true }) admin?: boolean,
    @Arg('filter', { nullable: true }) filter?: string,
  ): Promise<PostListResponse | null> {
    let userId: string | undefined

    if (authorization) {
      try {
        const user = decodeAccessToken(authorization)
        if (user?.id) {
          userId = user.id
        }
      } catch (_error) {
        // optional: log error but do not throw
        console.warn('Invalid auth token, proceeding as anonymous')
      }
    }

    return this.postService.getPosts(cursor, shopId, admin, filter, userId)
  }

  @Query(() => Post)
  async getPostsById(@Arg('postId') postId: string): Promise<Post> {
    return this.postService.getPostsById(postId)
  }
  @Mutation(() => Post)
  async createPost(
    @Arg('payload', () => CreatePostPayload) payload: CreatePostPayload,
    @Ctx() { authorization }: ShopiContext,
  ): Promise<Post> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    let shop: Shop | null
    try {
      shop = await this.userService.findExistingShop({ id: user.id })
    } catch (_error) {
      throw handleErrorResponse(500, 'Error finding shop')
    }

    if (!shop) {
      throw handleErrorResponse(404, 'Shop not found')
    }

    try {
      return await this.postService.createPost(payload, shop.id)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error creating post')
    }
  }

  @Mutation(() => Post)
  async likePost(
    @Ctx() { authorization }: ShopiContext,
    @Arg('postId') postId: string,
  ): Promise<Post> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    let userFromDb: User | null
    try {
      userFromDb = (await UserModel.findById(user.id)) as User
    } catch (_error) {
      throw handleErrorResponse(500, 'Error finding user in database')
    }

    if (!userFromDb) {
      throw handleErrorResponse(
        404,
        'User not found. It appears that your account has been removed from our records.',
      )
    }

    try {
      return await this.postService.likePost(postId, user.id)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error liking post')
    }
  }

  @Mutation(() => Comment)
  async addPostComment(
    @Arg('postId') postId: string,
    @Arg('text') text: string,
    @Ctx() { authorization }: ShopiContext,
  ): Promise<Comment> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    try {
      return await this.postService.addPostComment(postId, text, user.id)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error adding comment')
    }
  }

  @Mutation(() => Post)
  async deletePost(@Arg('postId') postId: string): Promise<Post> {
    return this.postService.deletePost(postId)
  }

  @Authorized('ADMIN')
  @Mutation(() => Post)
  async approvePost(@Arg('postId') postId: string): Promise<Post> {
    return this.postService.approvePost(postId)
  }

  // Other resolver methods...
  // updateShopShipping -> product level
}
