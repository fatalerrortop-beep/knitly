import React from 'react';

export default function FeedView({ posts }) {
  return (
    <div className="w-full max-w-56 bg-surface rounded-xl p-4">
      <h2 className="text-main font-semibold mb-3">Лента</h2>
      {posts.map(post => (
        <div key={post.id} className="p-3 rounded-lg hover:bg-hoverbg group border-b border-line last:border-none">
          <div className="flex items-center gap-2 mb-2">
            <img src={post.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
            <span className="text-main font-medium">{post.author}</span>
          </div>
          {post.text && <p className="text-muted mb-2">{post.text}</p>}
          {post.imageSrc && <img src={post.imageSrc} alt="" className="max-h-48 rounded-lg object-cover" />}
        </div>
      ))}
    </div>
  );
}