import { Types } from 'mongoose'
import { Service } from 'typedi'
import type {
  Comment,
  Post,
  PostListResponse,
  PostPageInfo,
} from '../domain/post/Post'
import type { CreatePostPayload } from '../domain/post/dto'
import { CommentModel, PostModel } from '../entities/Post'
import { FollowerModel } from '../entities/Shop'

@Service()
export class PostRepository {
  async getPosts(
    cursor: string | null | undefined,
    shopId?: string,
    admin?: boolean,
    filter?: string,
    userId?: string,
  ): Promise<PostListResponse | null> {
    try {
      const pageSize = 10 // Set your desired page size
      const query: any = {}

      // If a cursor is provided, add it to the query
      if (cursor) {
        query._id = { $lt: new Types.ObjectId(cursor) }
      }
      if (filter) {
        switch (filter) {
          case 'for_you':
            // No special filter
            break
          case 'following':
            if (userId) {
              // Find all shops the user follows
              const shopsUserFollows = await FollowerModel.find({
                user: userId,
              }).select('shop') // only get the shop field

              const shopIds = shopsUserFollows.map((f) => f.shop)

              query.shop = { $in: shopIds }
            }

            break
          case 'saved_posts':
            /*   if (!userId)
              throw new Error('User ID is required for saved_posts filter')
            const savedPosts = await getUserSavedPostIds(userId)
            query._id = { ...query._id, $in: savedPosts } */
            break
          case 'reels':
            query.isImages = false
            break
        }
      }

      if (shopId) {
        query.shop = shopId
      }
      if (!admin) {
        query.approved = true
      }

      const pathsToPopulate = ['products', 'shop', 'likes']

      // Fetch posts from the database
      const posts = await PostModel.find(query)
        .sort({ _id: -1 }) // Sort in descending order based on ObjectId
        .limit(pageSize + 1) // Fetch one additional post to determine hasNextPage
        .populate(pathsToPopulate.map((path) => ({ path })))
        .exec()

      const hasNextPage = posts.length > pageSize
      const edges = hasNextPage ? posts.slice(0, -1) : posts

      const endCursor = hasNextPage
        ? edges[edges.length - 1]._id.toHexString()
        : null

      const pageInfo: PostPageInfo = {
        endCursor,
        hasNextPage,
        totalCount: shopId
          ? await PostModel.countDocuments({ shop: shopId })
          : await PostModel.countDocuments(),
      }

      return {
        post: edges.map((node: any) => node),
        pageInfo,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to retrieve paginated posts.')
    }
  }

  async createPost(payload: CreatePostPayload, shopId: string): Promise<Post> {
    try {
      const result = (await PostModel.create({
        ...payload,
        shop: shopId,
      })) as unknown as Post
      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to create post')
    }
  }

  async likePost(postId: string, userId: string): Promise<Post> {
    try {
      const post = await PostModel.findOne({ _id: postId })

      if (!post) {
        throw new Error('post not found')
      }

      const userIndex = post?.likes?.findIndex(
        (likedUser) => likedUser.toString() === userId,
      )
      if (userIndex === -1) {
        await PostModel.updateOne({ _id: postId }, { $push: { likes: userId } })
      } else {
        await PostModel.updateOne({ _id: postId }, { $pull: { likes: userId } })
      }
      const updatedPost = await PostModel.findOne({ _id: postId }).populate('likes')

      return updatedPost as unknown as Post
    } catch (error) {
      console.error(error)
      throw new Error('Failed to like the post')
    }
  }

  async getPostsById(postId: string): Promise<Post> {
    try {
      const pathsToPopulate = ['products', 'shop', 'likes']

      const post = await PostModel.findOne({
        _id: postId,
      })
        .sort({ _id: -1 }) // Sort in descending order based on ObjectId
        .populate(pathsToPopulate.map((path) => ({ path })))
        .exec()

      return post as unknown as Post
    } catch (error) {
      console.error(error)
      throw new Error('Failed to posts.')
    }
  }

  async deletePost(postId: string): Promise<Post> {
    try {
      const result = await PostModel.findByIdAndDelete(
        {
          _id: postId,
        },
        { new: true },
      )
      return result as unknown as Post
    } catch (error) {
      console.error(error)
      throw new Error('Failed to delete post.')
    }
  }

  async addPostComment(
    postId: string,
    text: string,
    userId: string,
  ): Promise<Comment> {
    try {
      const result = (await CommentModel.create({
        post: postId,
        text,
        user: userId,
      })) as unknown as Comment
      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed post comment')
    }
  }

  async approvePost(postId: string): Promise<Post> {
    try {
      // Find the product by ID to retrieve its current stock status
      const post = (await PostModel.findById(postId)) as unknown as Post

      if (!post) {
        throw new Error('Post not found')
      }

      // Toggle the approved status
      const newApprovedStatus = !post.approved

      // Update the product with the new stock status
      const updatedPost = (await PostModel.findOneAndUpdate(
        { _id: postId },
        { approved: newApprovedStatus },
        { new: true },
      )) as unknown as Post

      return updatedPost
    } catch (error) {
      console.error(error)
      throw new Error('Failed to toggle post approval')
    }
  }
}
