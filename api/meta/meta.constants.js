const GRAPH_API_ORIGIN = 'https://graph.facebook.com';
const DEFAULT_API_VERSION = 'v21.0';
const MAX_MEDIA_PER_PAGE = 100;

const DEFAULT_BUSINESS_ACCOUNT_FIELDS = [
  'id',
  'username',
  'name',
  'biography',
  'followers_count',
  'follows_count',
  'media_count',
  'profile_picture_url',
  'website',
].join(',');

const DEFAULT_MEDIA_FIELDS = [
  'id',
  'caption',
  'media_type',
  'media_url',
  'permalink',
  'timestamp',
  'username',
  'like_count',
  'comments_count',
  'children{id,media_type,media_url,permalink}',
].join(',');

module.exports = {
  GRAPH_API_ORIGIN,
  DEFAULT_API_VERSION,
  MAX_MEDIA_PER_PAGE,
  DEFAULT_BUSINESS_ACCOUNT_FIELDS,
  DEFAULT_MEDIA_FIELDS,
};