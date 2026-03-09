import { Service } from 'typedi'
import type { Comment, Post, PostListResponse } from '../domain/post/Post'
import type { CreatePostPayload } from '../domain/post/dto'

import type { PostRepository } from '../repositories/PostRepository'

@Service()
export class PostService {
  constructor(private postRepository: PostRepository) {}

  async getPosts(
    cursor?: string | null | undefined,
    shopId?: string,
    admin?: boolean,
    filter?: string,
    userId?: string,
  ): Promise<PostListResponse | null> {
    return await this.postRepository.getPosts(cursor, shopId, admin, filter, userId)
  }

  async createPost(payload: CreatePostPayload, shopId: string): Promise<Post> {
    return await this.postRepository.createPost(payload, shopId)
  }

  async likePost(postId: string, userId: string): Promise<Post> {
    return await this.postRepository.likePost(postId, userId)
  }

  async deletePost(postId: string): Promise<Post> {
    return await this.postRepository.deletePost(postId)
  }

  async getPostsById(postId: string): Promise<Post> {
    return this.postRepository.getPostsById(postId)
  }

  async approvePost(postId: string): Promise<Post> {
    return this.postRepository.approvePost(postId)
  }

  async addPostComment(
    postId: string,
    text: string,
    userId: string,
  ): Promise<Comment> {
    return this.postRepository.addPostComment(postId, text, userId)
  }
}
