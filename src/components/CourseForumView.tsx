import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Flag,
  Lock,
  Pin,
  Plus,
  Reply,
  Trash2,
  Unlock,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  FORUM_FLAIRS,
  type Course,
  type ForumFlair,
  type ForumSort,
  type ReplyTreeNode,
} from '../types/kagglearn';
import {
  buildReplyTree,
  formatRelativeTime,
  sortAndFilterPosts,
  validatePostForm,
} from '../utils/logic';
import { KaggleTierBadge } from './KaggleTierBadge';

interface CourseForumViewProps {
  course: Course;
  onEnroll?: () => void;
}

export function CourseForumView({ course, onEnroll }: CourseForumViewProps) {
  const {
    currentUser,
    posts,
    replies,
    userVotes,
    effectiveRole,
    authorBadges,
    hasForumAccess,
    createForumPost,
    createForumReply,
    voteOnItem,
    togglePinPost,
    toggleLockPost,
    toggleFlagPost,
    deleteForumPost,
    toggleVerifyReply,
  } = usePlatform();

  const [selectedFlair, setSelectedFlair] = useState<'All' | ForumFlair>('All');
  const [sortBy, setSortBy] = useState<ForumSort>('new');
  const [searchQuery, setSearchQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newFlair, setNewFlair] = useState<ForumFlair>('Question');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<{ postId: string; parentReplyId?: string } | null>(
    null,
  );
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [submittingReply, setSubmittingReply] = useState(false);

  const allowed = hasForumAccess(course.id);
  const canModerate =
    effectiveRole === 'admin' ||
    (effectiveRole === 'teacher' && course.instructorId === currentUser.uid);

  const coursePosts = useMemo(
    () => posts.filter((p) => p.courseId === course.id),
    [posts, course.id],
  );

  const filteredPosts = useMemo(
    () =>
      sortAndFilterPosts(coursePosts, {
        flair: selectedFlair,
        sort: sortBy,
        search: searchQuery,
      }),
    [coursePosts, selectedFlair, sortBy, searchQuery],
  );

  // ---------------- STRICT DEDICATED FORUM ACCESS GATE ----------------
  if (!allowed) {
    return (
      <div className="max-w-3xl mx-auto border border-[#E5E3DC] rounded-md bg-[#FAF9F6] p-8 text-center space-y-3">
        <Lock className="w-5 h-5 text-[#62605B] mx-auto" />
        <h2 className="font-display text-base font-semibold text-[#171715]">
          Dedicated Course Forum — Access Restricted
        </h2>
        {effectiveRole === 'student' ? (
          <>
            <p className="text-xs text-[#62605B] max-w-md mx-auto">
              Only students enrolled in <strong>{course.title}</strong> and its course instructor
              can view or participate in <span className="font-mono">c/{course.slug}</span>.
            </p>
            {onEnroll && (
              <button
                type="button"
                onClick={onEnroll}
                className="px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] transition-all rounded-md cursor-pointer"
              >
                Enroll to Access Forum
              </button>
            )}
          </>
        ) : (
          <p className="text-xs text-[#62605B] max-w-md mx-auto">
            This course forum belongs to <strong>{course.instructorName}</strong>. Teachers can
            only access and moderate forums for courses they created.
          </p>
        )}
      </div>
    );
  }

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validatePostForm({ title: newTitle, body: newBody });
    if (!validation.valid) {
      setFormError(validation.error || 'Please complete all fields.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const result = await createForumPost({
        courseId: course.id,
        title: newTitle.trim(),
        body: newBody.trim(),
        flair: newFlair,
      });
      if (result.ok) {
        setNewTitle('');
        setNewBody('');
        setComposerOpen(false);
        setSelectedFlair('All');
        setSearchQuery('');
        setSortBy('new');
        if (result.id) setExpandedPostId(result.id);
      } else {
        setFormError(result.error || 'Unable to save post. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget) return;
    if (replyText.trim().length < 2) {
      setReplyError('Reply must be at least 2 characters.');
      return;
    }
    setReplyError(null);
    setSubmittingReply(true);
    try {
      const result = await createForumReply({
        courseId: course.id,
        postId: replyTarget.postId,
        parentReplyId: replyTarget.parentReplyId,
        body: replyText.trim(),
      });
      if (result.ok) {
        setReplyText('');
        setReplyTarget(null);
        setExpandedPostId(replyTarget.postId);
      } else {
        setReplyError(result.error || 'Unable to save reply. Please try again.');
      }
    } finally {
      setSubmittingReply(false);
    }
  };

  const renderReplyNode = (
    node: ReplyTreeNode,
    postId: string,
    postLocked: boolean,
    depth: number,
  ) => {
    const myVote = userVotes[`reply:${node.id}`] ?? 0;
    const replyBadge = authorBadges[node.authorId]?.[course.id];

    return (
      <div
        key={node.id}
        className={`${depth > 0 ? 'ml-5 pl-3 border-l border-[#E5E3DC]' : ''} pt-3 space-y-1.5`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 text-[#62605B]">
            <span className="font-semibold text-[#171715]">{node.authorName}</span>
            <span className="capitalize">{node.authorRole}</span>
            {replyBadge && (
              <KaggleTierBadge
                tier={replyBadge.tier}
                scorePercent={replyBadge.scorePercent}
                size="xs"
              />
            )}
            <span aria-hidden="true">·</span>
            <span>{formatRelativeTime(node.createdAt)}</span>
            {node.isVerifiedAnswer && (
              <span className="inline-flex items-center gap-1 text-[#165B3C] font-medium">
                <Check className="w-3 h-3" /> Verified Answer
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={`Upvote reply by ${node.authorName}`}
              onClick={() => void voteOnItem(course.id, 'reply', node.id, 1)}
              className={`p-1 rounded hover:bg-[#FAF9F6] cursor-pointer ${
                myVote === 1 ? 'text-[#165B3C]' : 'text-[#62605B]'
              }`}
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-medium tabular-nums text-[#171715]">{node.voteScore}</span>
            <button
              type="button"
              aria-label={`Downvote reply by ${node.authorName}`}
              onClick={() => void voteOnItem(course.id, 'reply', node.id, -1)}
              className={`p-1 rounded hover:bg-[#FAF9F6] cursor-pointer ${
                myVote === -1 ? 'text-red-600' : 'text-[#62605B]'
              }`}
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>

            {(!postLocked || canModerate) && (
              <button
                type="button"
                onClick={() => {
                  setReplyTarget({ postId, parentReplyId: node.id });
                  setReplyError(null);
                }}
                className="inline-flex items-center gap-1 text-xs text-[#62605B] hover:text-[#171715] cursor-pointer ml-1"
              >
                <Reply className="w-3 h-3" />
                <span>Reply</span>
              </button>
            )}

            {canModerate && (
              <button
                type="button"
                onClick={() => void toggleVerifyReply(postId, node.id, !node.isVerifiedAnswer)}
                className="text-xs font-medium text-[#165B3C] hover:text-[#171715] cursor-pointer ml-1"
              >
                {node.isVerifiedAnswer ? 'Unverify' : 'Verify Answer'}
              </button>
            )}
          </div>
        </div>

        <p className="text-sm text-[#171715] whitespace-pre-wrap leading-relaxed">{node.body}</p>

        {node.children.map((child) => renderReplyNode(child, postId, postLocked, depth + 1))}
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#171715]">
            c/{course.slug} Discussions
          </h2>
          <p className="text-xs text-[#62605B] tabular-nums">
            {coursePosts.length} {coursePosts.length === 1 ? 'thread' : 'threads'} · Dedicated
            course community for enrolled students and instructor.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen((open) => !open)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] active:scale-[0.98] transition-all rounded-md whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{composerOpen ? 'Cancel' : 'New Thread'}</span>
        </button>
      </div>

      {/* New Post Form */}
      {composerOpen && (
        <form
          onSubmit={(e) => void handleCreatePost(e)}
          className="border border-[#E5E3DC] rounded-md bg-[#FAF9F6] p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-3">
              <label htmlFor="forum-post-title" className="block text-xs font-medium text-[#171715] mb-1">
                Title
              </label>
              <input
                id="forum-post-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ask a technical question or share a resource"
                className="w-full px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] focus:outline-none focus:border-[#165B3C]"
              />
            </div>
            <div>
              <label htmlFor="forum-post-flair" className="block text-xs font-medium text-[#171715] mb-1">
                Topic
              </label>
              <select
                id="forum-post-flair"
                value={newFlair}
                onChange={(e) => setNewFlair(e.target.value as ForumFlair)}
                className="w-full px-2.5 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715]"
              >
                {FORUM_FLAIRS.map((flair) => (
                  <option key={flair} value={flair}>
                    {flair}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="forum-post-body" className="block text-xs font-medium text-[#171715] mb-1">
              Details
            </label>
            <textarea
              id="forum-post-body"
              rows={3}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Include relevant code context, error messages, or dataset details..."
              className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] focus:outline-none focus:border-[#165B3C]"
            />
          </div>

          {formError && <p className="text-xs text-red-600">{formError}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-[#62605B] border border-[#E5E3DC] bg-[#FFFFFF] rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 active:scale-[0.98] rounded-md cursor-pointer"
            >
              {submitting ? 'Posting...' : 'Post Thread'}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Sort Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-y border-[#E5E3DC] py-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter discussions by topic">
          {(['All', ...FORUM_FLAIRS] as const).map((flair) => (
            <button
              key={flair}
              type="button"
              onClick={() => setSelectedFlair(flair)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                selectedFlair === flair
                  ? 'bg-[#171715] text-[#FFFFFF] border-[#171715]'
                  : 'bg-[#FFFFFF] text-[#62605B] border-[#E5E3DC] hover:text-[#171715]'
              }`}
            >
              {flair}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter threads..."
            aria-label="Search course discussions"
            className="px-2.5 py-1 text-xs bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] focus:outline-none focus:border-[#165B3C] w-40"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as ForumSort)}
            aria-label="Sort threads"
            className="px-2.5 py-1 text-xs bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] cursor-pointer"
          >
            <option value="new">Newest</option>
            <option value="top">Top (Votes)</option>
            <option value="unanswered">Unanswered</option>
          </select>
        </div>
      </div>

      {/* Thread List */}
      {filteredPosts.length === 0 ? (
        <div className="border border-[#E5E3DC] rounded-md p-8 text-center text-xs text-[#62605B] bg-[#FAF9F6]">
          No threads match this filter.
        </div>
      ) : (
        <div className="border border-[#E5E3DC] rounded-md divide-y divide-[#E5E3DC] bg-[#FFFFFF]">
          {filteredPosts.map((post) => {
            const myVote = userVotes[`post:${post.id}`] ?? 0;
            const postReplies = replies.filter((r) => r.postId === post.id);
            const replyTree = buildReplyTree(postReplies);
            const isExpanded = expandedPostId === post.id;
            const postBadge = authorBadges[post.authorId]?.[course.id];
            const isLocked = Boolean(post.locked);

            return (
              <article key={post.id} className="p-4 flex gap-3.5">
                {/* Vote Column */}
                <div className="flex flex-col items-center gap-0.5 pt-0.5 shrink-0 w-9">
                  <button
                    type="button"
                    aria-label={`Upvote ${post.title}`}
                    onClick={() => void voteOnItem(course.id, 'post', post.id, 1)}
                    className={`p-1 rounded hover:bg-[#FAF9F6] cursor-pointer ${
                      myVote === 1 ? 'text-[#165B3C]' : 'text-[#62605B]'
                    }`}
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-semibold tabular-nums text-[#171715]">
                    {post.voteScore}
                  </span>
                  <button
                    type="button"
                    aria-label={`Downvote ${post.title}`}
                    onClick={() => void voteOnItem(course.id, 'post', post.id, -1)}
                    className={`p-1 rounded hover:bg-[#FAF9F6] cursor-pointer ${
                      myVote === -1 ? 'text-red-600' : 'text-[#62605B]'
                    }`}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>

                {/* Thread Content */}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#62605B]">
                    <span className="font-medium text-[#171715]">{post.flair}</span>
                    {post.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#165B3C] font-medium">
                          <Pin className="w-3 h-3" /> Pinned
                        </span>
                      </>
                    )}
                    {isLocked && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                          <Lock className="w-3 h-3" /> Locked
                        </span>
                      </>
                    )}
                    {post.flagged && canModerate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                          <Flag className="w-3 h-3" /> Flagged
                        </span>
                      </>
                    )}
                    {post.hasVerifiedAnswer && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#165B3C] font-medium">
                          <Check className="w-3 h-3" /> Verified Answer
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      {post.authorName} ({post.authorRole})
                    </span>
                    {postBadge && (
                      <KaggleTierBadge
                        tier={postBadge.tier}
                        scorePercent={postBadge.scorePercent}
                        size="xs"
                      />
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeTime(post.createdAt)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                    className="text-left block cursor-pointer"
                  >
                    <h3 className="text-sm font-semibold text-[#171715] hover:text-[#165B3C]">
                      {post.title}
                    </h3>
                  </button>

                  <p className="text-sm text-[#171715] whitespace-pre-wrap leading-relaxed">
                    {post.body}
                  </p>

                  <div className="flex flex-wrap items-center gap-3.5 text-xs text-[#62605B] pt-1">
                    <button
                      type="button"
                      onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                      className="hover:text-[#171715] cursor-pointer tabular-nums"
                    >
                      {postReplies.length} {postReplies.length === 1 ? 'reply' : 'replies'}
                      {isExpanded ? ' (hide)' : ' (view)'}
                    </button>

                    {!isLocked || canModerate ? (
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedPostId(post.id);
                          setReplyTarget({ postId: post.id });
                          setReplyError(null);
                        }}
                        className="hover:text-[#171715] cursor-pointer"
                      >
                        Write reply
                      </button>
                    ) : (
                      <span className="text-amber-700">Replies locked</span>
                    )}

                    {canModerate && (
                      <>
                        <button
                          type="button"
                          onClick={() => void togglePinPost(post.id, !post.pinned)}
                          className="hover:text-[#171715] cursor-pointer"
                        >
                          {post.pinned ? 'Unpin' : 'Pin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleLockPost(post.id, !isLocked)}
                          className="inline-flex items-center gap-1 hover:text-[#171715] cursor-pointer"
                        >
                          {isLocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          <span>{isLocked ? 'Unlock' : 'Lock'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleFlagPost(post.id, !post.flagged)}
                          className="hover:text-[#171715] cursor-pointer"
                        >
                          {post.flagged ? 'Clear Flag' : 'Flag'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteForumPost(post.id)}
                          className="inline-flex items-center gap-1 text-red-600 hover:text-red-800 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>

                  {/* Nested Replies & Reply Form */}
                  {isExpanded && (
                    <div className="border-t border-[#E5E3DC] mt-3 pt-2 space-y-3">
                      {replyTree.length === 0 ? (
                        <p className="text-xs text-[#62605B] py-1">No replies yet.</p>
                      ) : (
                        <div className="divide-y divide-[#E5E3DC]">
                          {replyTree.map((node) => renderReplyNode(node, post.id, isLocked, 0))}
                        </div>
                      )}

                      {replyTarget?.postId === post.id && (!isLocked || canModerate) && (
                        <form
                          onSubmit={(e) => void handleCreateReply(e)}
                          className="bg-[#FAF9F6] border border-[#E5E3DC] rounded-md p-3 space-y-2"
                        >
                          <label htmlFor={`reply-${post.id}`} className="block text-xs font-medium text-[#171715]">
                            {replyTarget.parentReplyId ? 'Reply to comment' : 'Add a reply'}
                          </label>
                          <textarea
                            id={`reply-${post.id}`}
                            rows={2}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Write your reply..."
                            className="w-full px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#E5E3DC] rounded-md text-[#171715] focus:outline-none focus:border-[#165B3C]"
                          />
                          {replyError && <p className="text-xs text-red-600">{replyError}</p>}
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setReplyTarget(null)}
                              className="px-2.5 py-1 text-xs text-[#62605B] border border-[#E5E3DC] bg-[#FFFFFF] rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={submittingReply}
                              className="px-3 py-1 text-xs font-medium text-[#FFFFFF] bg-[#165B3C] hover:bg-[#0F442C] disabled:opacity-50 active:scale-[0.98] rounded-md cursor-pointer"
                            >
                              {submittingReply ? 'Posting...' : 'Post Reply'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
