const INTERACTION_TYPES = Object.freeze(['like', 'comment', 'reply', 'favorite', 'mention']);
const NOTIFICATION_TYPES = Object.freeze([...INTERACTION_TYPES, 'system']);

module.exports = { INTERACTION_TYPES, NOTIFICATION_TYPES };
