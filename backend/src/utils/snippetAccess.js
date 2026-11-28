export function canViewSnippet(snippet, user) {
  if (!snippet) return false;
  if (snippet.visibility === 'public' || snippet.visibility === 'unlisted') return true;
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  const uid = user._id.toString();
  const ownerId = snippet.owner?._id ? snippet.owner._id.toString() : snippet.owner.toString();
  if (ownerId === uid) return true;
  return snippet.collaborators?.some((c) => {
    const cid = c.user?._id ? c.user._id.toString() : c.user.toString();
    return cid === uid;
  });
}

export function canEditSnippet(snippet, user) {
  if (!snippet || !user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role === 'VIEWER') return false;
  const uid = user._id.toString();
  const ownerId = snippet.owner?._id ? snippet.owner._id.toString() : snippet.owner.toString();
  if (ownerId === uid) return true;
  return snippet.collaborators?.some((c) => {
    const cid = c.user?._id ? c.user._id.toString() : c.user.toString();
    return cid === uid && c.permission === 'EDITOR';
  });
}

export function isOwnerOrAdmin(snippet, user) {
  if (!snippet || !user) return false;
  if (user.role === 'ADMIN') return true;
  const ownerId = snippet.owner?._id ? snippet.owner._id.toString() : snippet.owner.toString();
  return ownerId === user._id.toString();
}
