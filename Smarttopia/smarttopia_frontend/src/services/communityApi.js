import API from "./api";

export const getCommunityPosts = (params = {}) =>
    API.get("/community/posts", { params });

export const createCommunityPost = (data) =>
    API.post("/community/posts", data);

export const updateCommunityPost = (postId, data) =>
    API.put(`/community/posts/${postId}`, data);

export const deleteCommunityPost = (postId) =>
    API.delete(`/community/posts/${postId}`);

export const togglePostLike = (postId) =>
    API.post(`/community/posts/${postId}/like`);

export const getPostComments = (postId) =>
    API.get(`/community/posts/${postId}/comments`);

export const createComment = (postId, data) =>
    API.post(`/community/posts/${postId}/comments`, data);

export const updateComment = (commentId, data) =>
    API.put(`/community/comments/${commentId}`, data);

export const deleteComment = (commentId) =>
    API.delete(`/community/comments/${commentId}`);

export const toggleCommentVote = (commentId) =>
    API.post(`/community/comments/${commentId}/vote`);

export const acceptAnswer = (postId, commentId) =>
    API.post(`/community/posts/${postId}/accept-answer/${commentId}`);

// Phase 3: Study Groups & Events
export const getStudyGroups = (params = {}) => API.get("/community/groups", { params });
export const createStudyGroup = (data) => API.post("/community/groups", data);
export const joinStudyGroup = (groupId) => API.post(`/community/groups/${groupId}/join`);
export const leaveStudyGroup = (groupId) => API.post(`/community/groups/${groupId}/leave`);
export const getCommunityEvents = () => API.get("/community/events");
export const registerForEvent = (eventId) => API.post(`/community/events/${eventId}/register`);
export const cancelEventRegistration = (eventId) => API.post(`/community/events/${eventId}/cancel-registration`);

// Phase 4: Resources, Notifications & Reports
export const getCommunityResources = () => API.get("/community/resources");
export const createCommunityResource = (data) => API.post("/community/resources", data);
export const toggleSaveResource = (resourceId) => API.post(`/community/resources/${resourceId}/save`);
export const getCommunityNotifications = () => API.get("/community/notifications");
export const markCommunityNotificationRead = (id) => API.post(`/community/notifications/${id}/read`);
export const getCommunityAnnouncements = () => API.get("/community/announcements");

// Phase 5: Gamification & Stats
export const getCommunityLeaderboard = (period = "all_time") =>
    API.get("/community/leaderboard", { params: { period } });
export const updateCommunityResource = (id, data) => API.put(`/community/resources/${id}`, data);
export const deleteCommunityResource = (id) => API.delete(`/community/resources/${id}`);
export const adminDismissReport = (id) => API.post(`/community/admin/reports/${id}/dismiss`);
export const adminModerateContent = (type, id, action) => API.post(`/community/admin/content/${type}/${id}/${action}`);
export const adminGetModerationHistory = () => API.get("/community/admin/moderation-history");
export const adminGetCommunityUsers = () => API.get("/community/admin/users");
export const adminSuspendCommunityUser = (userId, reason, days = 7) =>
    API.post(`/community/admin/suspend/${userId}`, { reason, days });
export const adminReactivateCommunityUser = (userId) =>
    API.post(`/community/admin/reactivate/${userId}`);
export const getMyAchievements = () => API.get("/community/my-achievements");
export const getMyCommunityStats = () => API.get("/community/my-stats");

// Study Group Management & Discussions
export const getGroupMembers = (groupId) => API.get(`/community/groups/${groupId}/members`);
export const toggleGroupModerator = (groupId, userId) => API.post(`/community/groups/${groupId}/members/${userId}/moderator`);
export const removeGroupMember = (groupId, userId) => API.delete(`/community/groups/${groupId}/members/${userId}`);
export const getGroupPosts = (groupId) => API.get(`/community/groups/${groupId}/posts`);
export const createGroupPost = (groupId, data) => API.post(`/community/groups/${groupId}/posts`, data);
export const togglePinGroupPost = (postId) => API.post(`/community/posts/${postId}/pin`);

// Admin Event Management
export const adminCreateEvent = (data) => API.post("/community/events", data);
export const adminCancelEvent = (eventId) => API.post(`/community/events/${eventId}/cancel`);
export const adminGetEventRegistrations = (eventId) => API.get(`/community/events/${eventId}/registrations`);
