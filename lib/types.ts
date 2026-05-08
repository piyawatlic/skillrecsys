export type Role = "user" | "admin";

export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
};

export type UserType =
  | "civil_servant"
  | "government_employee"
  | "special_teacher"
  | "other";

export type Certification = {
  occupation: string;
  branch: string;
  level: string;
};

export type Attachment = {
  name: string;
  type: string;
  dataUrl: string;
};

export type SkillRecord = {
  id: string;
  fullName: string;
  userType: UserType;
  major: string;
  hasCertification: boolean;
  certifications: Certification[];
  attachments: Attachment[];
  submittedAt: string;
  updatedAt: string;
  createdBy: string | null;
  createdByName?: string | null;
};

export type SkillRecordInput = {
  fullName: string;
  userType: UserType;
  major: string;
  hasCertification: boolean;
  certifications: Certification[];
  attachments: Attachment[];
};

export const userTypeLabels: Record<UserType, string> = {
  civil_servant: "ข้าราชการ",
  government_employee: "พนักงานราชการ",
  special_teacher: "ครูพิเศษสอน",
  other: "อื่น ๆ"
};

export const userTypeOptions: Array<{ value: UserType; label: string }> = [
  { value: "civil_servant", label: userTypeLabels.civil_servant },
  { value: "government_employee", label: userTypeLabels.government_employee },
  { value: "special_teacher", label: userTypeLabels.special_teacher },
  { value: "other", label: userTypeLabels.other }
];
