import API from "./api";

// Public Marketplace
export const getPublicMasterPrograms = (params = {}) => API.get("/global-degree/programs", { params });
export const getPublicMasterProgramDetail = (id) => API.get(`/global-degree/programs/${id}`);

// University Master's Management
export const getUniversityMasterPrograms = () => API.get("/university/master-programs");
export const createUniversityMasterProgram = (data) => API.post("/university/master-programs", data);
export const submitUniversityMasterProgram = (id) => API.post(`/university/master-programs/${id}/submit`);
export const getUniversityApplications = () => API.get("/university/applications");
export const issueUniversityOffer = (appId, data) => API.post(`/university/applications/${appId}/issue-offer`, data);
export const verifyDegreePayment = (paymentId) => API.post(`/university/degree-payments/${paymentId}/verify`);

// Student Master's Workflow
export const createDegreeApplication = (data) => API.post("/degree-applications", data);
export const getMyDegreeApplications = () => API.get("/degree-applications/my");
export const acceptDegreeOffer = (offerId) => API.post(`/degree-offers/${offerId}/accept`);
export const createDegreePayment = (data) => API.post("/degree-payments", data);
export const getMyInternationalCase = () => API.get("/international-students/my-case");

// Admin / Super Admin Approval
export const approveMasterProgram = (id) => API.post(`/admin/master-programs/${id}/approve`);
export const rejectMasterProgram = (id, reason) => API.post(`/admin/master-programs/${id}/reject`, { reason });
