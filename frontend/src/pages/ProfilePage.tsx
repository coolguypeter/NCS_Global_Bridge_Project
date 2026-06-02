import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Camera,
  Save,
  User,
  Languages,
  Sparkles,
  Loader2,
  AlertCircle,
  School,
  Check,
  Trash2,
  X,
  AlertTriangle,
} from "lucide-react";
import { Input, Select, Textarea } from "../components/common/FormElements";
import Button from "../components/common/Button";
import { useAuth } from "../contexts/AuthContext";
import { profileService } from "../services/profileService";
import { getFlagImageUrl } from "../utils/countryFlags";
import {
  CUSTOM_DEPARTMENT_VALUE,
  DEPARTMENT_OPTIONS,
  DEPARTMENTS,
} from "../data/departments";
import { NATIONALITIES } from "../data/nationalities";
import type { UserProfile } from "../types/user";

const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const [languagesString, setLanguagesString] = useState("");
  const [interestsString, setInterestsString] = useState("");
  const [isCustomDepartmentSelected, setIsCustomDepartmentSelected] =
    useState(false);

  const [formData, setFormData] = useState<Partial<UserProfile>>({
    name: "",
    student_id: "",
    department: "",
    nationality: "KR",
    role: "international",
    languages: [],
    interests: [],
    bio: "",
    profile_image_url: null,
  });

  const nationalityOptions = NATIONALITIES.map((nationality) => ({
    value: nationality.value,
    label: t(nationality.labelKey),
  }));

  const roleOptions = [
    { value: "korean", label: t("profile.roles.korean") },
    { value: "international", label: t("profile.roles.international") },
  ];

  const departmentOptions = DEPARTMENT_OPTIONS.map((department) => ({
    value: department.value,
    label: t(department.labelKey),
  }));

  const fetchProfile = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const profile = await profileService.getProfile(user.id);

      if (profile) {
        setFormData(profile);
        setLanguagesString(profile.languages?.join(", ") || "");
        setInterestsString(profile.interests?.join(", ") || "");
      }
    } catch (err: any) {
      console.error("Error fetching profile:", err.message);
      if (err.status === 401 || err.message?.includes("Permission denied")) {
        window.location.replace("/login");
        return;
      }
      setError(t("profile.messages.loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDepartmentChange = (
    e: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const { value } = e.target;

    if (value === CUSTOM_DEPARTMENT_VALUE) {
      setIsCustomDepartmentSelected(true);
      setFormData((prev) => ({ ...prev, department: "" }));
      return;
    }

    setIsCustomDepartmentSelected(false);
    setFormData((prev) => ({ ...prev, department: value }));
  };

  const handleCustomDepartmentChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setFormData((prev) => ({ ...prev, department: e.target.value }));
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    const parsedLanguages = languagesString
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== "");

    const parsedInterests = interestsString
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== "");

    const finalData = {
      ...formData,
      department:
        formData.department === CUSTOM_DEPARTMENT_VALUE
          ? ""
          : formData.department?.trim() || "",
      languages: parsedLanguages,
      interests: parsedInterests,
    };

    try {
      await profileService.updateProfile(user.id, finalData);

      setFormData(finalData);
      setSuccessMsg(t("profile.messages.saveSuccess"));
      setIsEditing(false);

      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      console.error("Error saving profile:", err.message);
      setError(t("profile.messages.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const handleImageClick = () => {
    if (isEditing && !uploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const imageUrl = await profileService.uploadProfileImage(file, user.id);
      setFormData((prev) => ({ ...prev, profile_image_url: imageUrl }));
      setSuccessMsg(t("profile.messages.imageSuccess"));
    } catch (err: any) {
      console.error("Error uploading image:", err.message);
      setError(t("profile.messages.imageError"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
        <p className="text-slate-500 font-medium">
          {t("profile.loading")}
        </p>
      </div>
    );
  }

  const flagUrl = getFlagImageUrl(formData.nationality || "");
  const selectedNationality = NATIONALITIES.find(n => n.value === formData.nationality);
  const nationalityLabel = selectedNationality ? t(selectedNationality.labelKey) : formData.nationality;
  const departmentValue = formData.department || "";
  const hasCustomDepartmentValue =
    departmentValue !== "" && !DEPARTMENTS.includes(departmentValue);
  const selectedDepartmentValue =
    isCustomDepartmentSelected || hasCustomDepartmentValue
      ? CUSTOM_DEPARTMENT_VALUE
      : departmentValue;
  const isCustomDepartment =
    selectedDepartmentValue === CUSTOM_DEPARTMENT_VALUE;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12 page-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 mb-10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
            {isEditing ? t("profile.titleEditing") : t("profile.title")}
          </h1>
          <p className="text-slate-500 mt-2 font-medium">
            {t("profile.description")}
          </p>
        </div>

        <div className="flex w-full sm:w-auto gap-3">
          {isEditing ? (
            <>
              <button
                onClick={() => setIsEditing(false)}
                disabled={saving || uploading}
                className="flex-grow sm:flex-grow-0 px-6 py-3.5 rounded-2xl font-bold transition-all bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-95 disabled:opacity-50"
              >
                {t("profile.actions.cancel")}
              </button>
              <button
                onClick={handleSave}
                disabled={saving || uploading}
                className="flex-grow sm:flex-grow-0 flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl font-bold transition-all shadow-lg active:scale-95 bg-blue-600 text-white hover:bg-blue-700 shadow-blue-100 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Save className="w-5 h-5" />
                )}
                {t("profile.actions.save")}
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl font-bold transition-all bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm active:scale-95"
            >
              {t("profile.actions.edit")}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm font-medium">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {successMsg && (
        <div className="mb-8 p-4 bg-green-50 border border-green-100 rounded-2xl flex items-center gap-3 text-green-600 text-sm font-medium">
          <div className="w-5 h-5 bg-green-600 rounded-full flex items-center justify-center text-white">
            <Check className="w-3 h-3" />
          </div>
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-10">
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col items-center">
            <div
              className={`relative group mb-6 ${isEditing && !uploading ? "cursor-pointer" : ""}`}
              onClick={handleImageClick}
            >
              <div className="w-40 h-40 rounded-full bg-slate-50 border-4 border-white shadow-xl overflow-hidden flex items-center justify-center transition-transform duration-500 group-hover:scale-105">
                {uploading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                    <span className="text-[10px] font-bold text-blue-500">
                      {t("profile.image.uploading")}
                    </span>
                  </div>
                ) : formData.profile_image_url ? (
                  <img
                    src={formData.profile_image_url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-20 h-20 text-slate-200" />
                )}
              </div>

              {isEditing && !uploading && (
                <div className="absolute bottom-2 right-2 bg-blue-600 p-3 rounded-full text-white shadow-xl border-4 border-white group-hover:scale-110 transition-transform">
                  <Camera className="w-5 h-5" />
                </div>
              )}

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/png, image/jpeg, image/jpg, image/webp"
              />
            </div>

            <div className="text-center">
              <p className="text-lg font-black text-slate-900 leading-tight mb-1">
                {formData.name}
              </p>
              <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
                {flagUrl ? (
                  <img
                    src={flagUrl}
                    alt=""
                    className="w-4 h-3 object-cover rounded-sm border border-slate-100"
                  />
                ) : (
                  <span>🌍</span>
                )}
                <span>{nationalityLabel}</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-6">
            <div className="flex items-center gap-2 text-blue-600 font-extrabold mb-2 uppercase tracking-wide text-sm">
              <User className="w-5 h-5" />
              {t("profile.sections.basic")}
            </div>

            <Input
              label={t("profile.fields.name")}
              name="name"
              value={formData.name || ""}
              onChange={handleInputChange}
              disabled={!isEditing}
              placeholder={t("profile.placeholders.name")}
            />

            <Input
              label={t("profile.fields.studentId")}
              name="student_id"
              value={formData.student_id || ""}
              onChange={handleInputChange}
              disabled={!isEditing}
              placeholder={t("profile.placeholders.studentId")}
            />

            <Select
              label={t("profile.fields.role")}
              name="role"
              value={formData.role || "international"}
              options={roleOptions}
              onChange={handleInputChange}
              disabled={!isEditing}
            />

            <Select
              label={t("profile.fields.nationality")}
              name="nationality"
              value={formData.nationality || "KR"}
              options={nationalityOptions}
              onChange={handleInputChange}
              disabled={!isEditing}
            />

            <Select
              label={t("profile.fields.department")}
              name="department"
              value={selectedDepartmentValue}
              options={departmentOptions}
              onChange={handleDepartmentChange}
              disabled={!isEditing}
            />

            {isCustomDepartment && (
              <input
                type="text"
                value={departmentValue}
                onChange={handleCustomDepartmentChange}
                disabled={!isEditing}
                placeholder={t("options.departments.customPlaceholder")}
                className="px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-50 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 text-slate-700 shadow-sm disabled:bg-slate-50 disabled:text-slate-500"
              />
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-blue-600 font-extrabold mb-8 uppercase tracking-wide text-sm">
              <Languages className="w-5 h-5" />
              {t("profile.sections.language")}
            </div>
            <div className="space-y-6">
              <Input
                label={t("profile.fields.languages")}
                placeholder={t("profile.placeholders.languages")}
                value={languagesString}
                onChange={(e) => setLanguagesString(e.target.value)}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-blue-600 font-extrabold mb-8 uppercase tracking-wide text-sm">
              <Sparkles className="w-5 h-5" />
              {t("profile.sections.interests")}
            </div>
            <div className="space-y-6 sm:space-y-8">
              <Input
                label={t("profile.fields.interests")}
                placeholder={t("profile.placeholders.interests")}
                value={interestsString}
                onChange={(e) => setInterestsString(e.target.value)}
                disabled={!isEditing}
              />

              <Textarea
                label={t("profile.fields.bio")}
                name="bio"
                placeholder={t("profile.placeholders.bio")}
                value={formData.bio || ""}
                onChange={handleInputChange}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-blue-600 font-extrabold mb-8 uppercase tracking-wide text-sm">
              <School className="w-5 h-5" />
              {t("profile.sections.schoolLife")}
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                {t("profile.schoolLife.prefix")} <strong>{formData.department || t("profile.schoolLife.unregistered")}</strong>
                {t("profile.schoolLife.middle")}{" "}
                <strong>{formData.role === "korean" ? t("profile.roles.korean") : t("profile.roles.international")}</strong>
                {t("profile.schoolLife.suffix")}
              </p>
            </div>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-red-600 font-extrabold mb-6 uppercase tracking-wide text-sm">
              <Trash2 className="w-5 h-5" />
              {t("profile.sections.account")}
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 bg-red-50/50 rounded-2xl border border-red-100">
              <div>
                <p className="text-sm font-bold text-slate-900 mb-1">
                  {t("profile.delete.title")}
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {t("profile.delete.descriptionLine1")}{" "}
                  <br className="hidden sm:block" />
                  {t("profile.delete.descriptionLine2")}
                </p>
              </div>

              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="px-5 py-2.5 bg-white border border-red-200 text-red-600 rounded-xl text-xs font-bold hover:bg-red-50 transition-colors shadow-sm active:scale-95"
              >
                {t("profile.delete.openButton")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => !isDeleting && setIsDeleteModalOpen(false)}
          />

          <div className="relative bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-600 font-bold">
                <AlertTriangle className="w-5 h-5" />
                {t("profile.delete.modalTitle")}
              </div>

              <button
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
                className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div className="space-y-3">
                <p className="text-sm text-slate-600 leading-relaxed font-medium">
                  {t("profile.delete.warningLine1")} <br />
                  <strong>{t("profile.delete.permanent")}</strong>{t("profile.delete.warningLine2")}
                </p>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs text-slate-500">
                  <p className="font-bold text-slate-700 mb-1">
                    {t("profile.delete.deletedInfoTitle")}
                  </p>
                  <ul className="list-disc list-inside space-y-0.5 ml-1">
                    <li>{t("profile.delete.deletedProfile")}</li>
                    <li>{t("profile.delete.deletedFriends")}</li>
                    <li>{t("profile.delete.deletedChats")}</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-700 ml-1">
                  {t("profile.delete.confirmPrompt")}{" "}
                  <span className="text-red-600 font-black">"{t("profile.delete.confirmWord")}"</span>
                  {t("profile.delete.confirmSuffix")}
                </p>

                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={t("profile.delete.confirmWord")}
                  className="w-full px-4 py-3.5 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-red-50 focus:border-red-500 outline-none transition-all font-bold text-center"
                  disabled={isDeleting}
                />
              </div>
            </div>

            <div className="p-6 bg-slate-50 flex gap-3">
              <Button
                variant="outline"
                fullWidth
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
              >
                {t("profile.actions.cancel")}
              </Button>

              <Button
                variant="danger"
                fullWidth
                disabled={deleteConfirmText !== t("profile.delete.confirmWord") || isDeleting}
                isLoading={isDeleting}
                onClick={async () => {
                  try {
                    setIsDeleting(true);
                    await profileService.deleteAccount();
                    window.location.replace("/login");
                  } catch (err: any) {
                    console.error("Account deletion error:", err.message);
                    alert(t("profile.delete.error"));
                    setIsDeleting(false);
                  }
                }}
              >
                {t("profile.delete.submit")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
