import { useEffect, useRef, useState } from "react";
import {
  User, GraduationCap, FileText, Send, CheckCircle2, ArrowRight, Camera, Upload,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Header from "../components/header";
import { useTheme } from "../context/ThemeContext";
import { ORG, TEAL, bb, bc, ba } from "../utils/homeConstants";
import internshipService from "../services/internshipService";

const SCHOOL_LEVELS = ["Secondary School", "Vocational / TVET", "College / University", "Other"];
const DURATIONS = [
  { value: "ONE_MONTH", label: "1 Month" },
  { value: "THREE_MONTHS", label: "3 Months" },
  { value: "SIX_MONTHS", label: "6 Months" },
  { value: "ONE_YEAR", label: "1 Year" },
];

const INITIAL_FORM = {
  fullName: "", email: "", phone: "", address: "",
  institution: "", level: "", fieldOfStudy: "", internshipType: "", period: "", preferredStart: "",
  skills: "", portfolioUrl: "", coverLetter: "",
};

export default function InternsPortal() {
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [photo, setPhoto] = useState(null);
  const [cvFile, setCvFile] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [application, setApplication] = useState(null);
  const photoInputRef = useRef(null);
  const cvInputRef = useRef(null);

  const bg      = isDark ? "#071418" : "#f5efe6";
  const bg2     = isDark ? "#0a1e28" : "#ede5da";
  const cardBg  = isDark ? "#0d3040" : "#ffffff";
  const border  = isDark ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.08)";
  const textC   = isDark ? "#fff"    : "#071418";
  const text2   = isDark ? "rgba(255,255,255,.55)" : "rgba(7,20,24,.6)";
  const text3   = isDark ? "rgba(255,255,255,.25)" : "rgba(7,20,24,.3)";
  const inputBg = isDark ? "#071418" : "#f8f6f2";
  const inputBorder      = isDark ? "rgba(255,255,255,.1)" : "rgba(0,0,0,.12)";
  const inputBorderFocus = ORG;
  const labelColor       = isDark ? "rgba(255,255,255,.6)" : "rgba(7,20,24,.6)";

  useEffect(() => {
    document.documentElement.scrollIntoView({ behavior: "smooth", block: "start" });
    internshipService.getTracks()
      .then((data) => setTracks(Array.isArray(data) ? data : []))
      .catch(() => setTracks([]));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setPhoto(ev.target?.result || null);
    reader.readAsDataURL(file);
  };

  const handleCv = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCvFile(file);
    if (errors.cv) setErrors((prev) => ({ ...prev, cv: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!formData.fullName.trim()) next.fullName = "Full name is required";
    if (!formData.email.trim()) next.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) next.email = "Enter a valid email";
    if (!formData.phone.trim()) next.phone = "Phone number is required";
    if (!formData.institution.trim()) next.institution = "School name is required";
    if (!formData.level) next.level = "Select your school level";
    if (!formData.internshipType) next.internshipType = "Select an internship track";
    if (!formData.period) next.period = "Select a preferred duration";
    if (!formData.skills.trim()) next.skills = "Add at least one skill";
    if (!formData.coverLetter.trim()) next.coverLetter = "Tell us why you want this internship";
    if (!cvFile) next.cv = "Upload your resume or CV";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      const firstError = document.querySelector('[data-error="true"]');
      firstError?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setLoading(true);
    try {
      const payload = new FormData();
      payload.append("fullName", formData.fullName.trim());
      payload.append("email", formData.email.trim());
      payload.append("phone", formData.phone.trim());
      if (formData.address.trim()) payload.append("address", formData.address.trim());
      payload.append("institution", formData.institution.trim());
      payload.append("level", formData.level);
      if (formData.fieldOfStudy.trim()) payload.append("fieldOfStudy", formData.fieldOfStudy.trim());
      payload.append("internshipType", formData.internshipType);
      payload.append("period", formData.period);
      if (formData.preferredStart) payload.append("preferredStart", formData.preferredStart);
      payload.append("skills", JSON.stringify(formData.skills.split(",").map((s) => s.trim()).filter(Boolean)));
      if (formData.portfolioUrl.trim()) {
        const url = formData.portfolioUrl.trim();
        payload.append("portfolioUrl", url.startsWith("http") ? url : `https://${url}`);
      }
      payload.append("coverLetter", formData.coverLetter.trim());
      payload.append("cv", cvFile);

      const result = await internshipService.submitApplication(payload);
      setApplication(result);
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      alert(err.message || "Failed to submit application. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (field) => ({
    background: inputBg,
    border: `1px solid ${errors[field] ? "#e84040" : inputBorder}`,
    color: textC,
    ...ba(14, 400, {}),
  });

  const Label = ({ children, required }) => (
    <label className="block mb-2" style={{ ...bc(10, 700, { letterSpacing: 3, textTransform: "uppercase", color: labelColor }) }}>
      {children}{required && <span style={{ color: ORG }}> *</span>}
    </label>
  );

  const FieldError = ({ field }) =>
    errors[field] ? (
      <p data-error="true" style={{ ...ba(11, 500, { color: "#e84040", marginTop: 4 }) }}>{errors[field]}</p>
    ) : null;

  const focusHandlers = (field) => ({
    onFocus: (e) => { e.target.style.borderColor = inputBorderFocus; },
    onBlur: (e) => { e.target.style.borderColor = errors[field] ? "#e84040" : inputBorder; },
  });

  if (submitted) {
    return (
      <div style={{ background: bg }}>
        <Header title="Apply For An Internship" path="Internships / Apply" />
        <div style={{ background: bg }}>
          <div className="max-w-[720px] mx-auto px-5 sm:px-10 py-16 lg:py-24">
            <div className="p-8 sm:p-12 text-center relative overflow-hidden" style={{ background: cardBg, border: `1px solid ${border}` }}>
              <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: ORG }} />
              <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{ background: "rgba(74,222,128,.12)", border: "1px solid rgba(74,222,128,.3)" }}>
                <CheckCircle2 size={30} color="#4ade80" />
              </div>
              <h2 style={{ ...bb("clamp(28px,4vw,42px)", { letterSpacing: 2, color: textC, lineHeight: 1 }) }}>
                APPLICATION SUBMITTED
              </h2>
              <p className="mt-4 max-w-[480px] mx-auto" style={{ ...ba(14, 400, { color: text2, lineHeight: 1.8 }) }}>
                Thank you, <strong style={{ color: textC }}>{formData.fullName}</strong>. Our team will review
                your application and reach out at{" "}
                <strong style={{ color: textC }}>{formData.email}</strong>.
              </p>
              {application?.id && (
                <div className="mt-6 inline-block px-4 py-2" style={{ background: bg2, border: `1px solid ${border}` }}>
                  <span style={{ ...bc(10, 700, { letterSpacing: 2, textTransform: "uppercase", color: text3 }) }}>Reference ID </span>
                  <span style={{ ...bc(13, 700, { color: ORG, letterSpacing: 1 }) }}>{application.id.slice(0, 8).toUpperCase()}</span>
                </div>
              )}
              <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={() => { setSubmitted(false); setFormData(INITIAL_FORM); setPhoto(null); setCvFile(null); }}
                  className="px-6 py-3 cursor-pointer"
                  style={{ background: bg2, border: `1px solid ${border}`, color: textC, ...ba(13, 600, {}) }}
                >
                  Submit Another Application
                </button>
                <button
                  onClick={() => navigate("/")}
                  className="btn-primary px-6 py-3 border-none cursor-pointer flex items-center justify-center gap-2"
                  style={{ background: ORG, ...bb(14, { letterSpacing: 2, color: "#fff" }) }}
                >
                  Back to Home <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: bg }}>
      <Header title="Apply For An Internship" path="Internships / Apply" />

      {/* Intro strip */}
      <div style={{ background: bg2 }}>
        <div className="mx-auto px-5 sm:px-10 lg:px-20 py-14">
          <div className="flex items-center gap-3 mb-4"
            style={{ ...bc(10, 700, { letterSpacing: 5, textTransform: "uppercase", color: ORG }) }}>
            <div className="w-6 h-[2px]" style={{ background: ORG }} />
            Join The Team
          </div>
          <h2 style={{ ...bb("clamp(32px,5vw,52px)", { lineHeight: .95, letterSpacing: 2, color: textC }) }}>
            START YOUR<br /><span style={{ color: ORG }}>CAREER WITH US</span>
          </h2>
          <p className="mt-4 max-w-[620px]" style={{ ...ba(14, 300, { color: text2, lineHeight: 1.8 }) }}>
            Tell us about yourself, your school and the internship track you're interested in.
            Every application is reviewed manually and we'll reach out by email.
          </p>
        </div>
      </div>

      {/* Form */}
      <div style={{ background: bg }}>
        <div className="px-5 sm:px-10 lg:px-20 py-16 lg:py-20">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-0.5">

            {/* Section: Personal Details */}
            <div className="p-8 sm:p-10" style={{ background: cardBg, border: `1px solid ${border}` }}>
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 rounded flex items-center justify-center"
                  style={{ background: "rgba(26,92,120,.12)", border: "1px solid rgba(26,92,120,.3)" }}>
                  <User size={16} color={TEAL} />
                </div>
                <h3 style={{ ...bb(26, { letterSpacing: 1, color: textC, lineHeight: 1 }) }}>PERSONAL DETAILS</h3>
              </div>

              <div className="flex items-center gap-5 mb-8 flex-wrap">
                <div className="relative flex-shrink-0">
                  <div className="w-20 h-20 rounded-full flex items-center justify-center overflow-hidden"
                    style={{ background: bg2, border: `2px solid ${border}` }}>
                    {photo
                      ? <img src={photo} alt="" className="w-full h-full object-cover" />
                      : <User size={28} color={text3} />}
                  </div>
                  <button type="button" onClick={() => photoInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 rounded-full flex items-center justify-center cursor-pointer border-none"
                    style={{ width: 28, height: 28, background: ORG, color: "#fff" }}>
                    <Camera size={13} />
                  </button>
                  <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
                </div>
                <p style={{ ...ba(12, 400, { color: text3, maxWidth: 320 }) }}>
                  Candidate photo (optional) — helps our reviewers put a face to the application.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <Label required>Full Name</Label>
                  <input type="text" name="fullName" value={formData.fullName} onChange={handleChange}
                    placeholder="e.g. Uwase Aline" className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("fullName")} {...focusHandlers("fullName")} />
                  <FieldError field="fullName" />
                </div>
                <div>
                  <Label required>Email Address</Label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange}
                    placeholder="you@example.com" className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("email")} {...focusHandlers("email")} />
                  <FieldError field="email" />
                </div>
                <div>
                  <Label required>Phone Number</Label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange}
                    placeholder="+250 7__ ___ ___" className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("phone")} {...focusHandlers("phone")} />
                  <FieldError field="phone" />
                </div>
                <div>
                  <Label>Address</Label>
                  <input type="text" name="address" value={formData.address} onChange={handleChange}
                    placeholder="e.g. Kicukiro, Kigali" className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("address")} {...focusHandlers("address")} />
                </div>
              </div>
            </div>

            {/* Section: Academic Background */}
            <div className="p-8 sm:p-10" style={{ background: cardBg, border: `1px solid ${border}` }}>
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 rounded flex items-center justify-center"
                  style={{ background: "rgba(232,98,26,.1)", border: "1px solid rgba(232,98,26,.25)" }}>
                  <GraduationCap size={16} color={ORG} />
                </div>
                <h3 style={{ ...bb(26, { letterSpacing: 1, color: textC, lineHeight: 1 }) }}>ACADEMIC BACKGROUND</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <Label required>School Name</Label>
                  <input type="text" name="institution" value={formData.institution} onChange={handleChange}
                    placeholder="e.g. GS Kicukiro, IPRC Kigali, University of Rwanda…"
                    className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("institution")} {...focusHandlers("institution")} />
                  <FieldError field="institution" />
                </div>

                <div>
                  <Label required>School Level</Label>
                  <select name="level" value={formData.level} onChange={handleChange}
                    className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("level")} {...focusHandlers("level")}>
                    <option value="">Select level…</option>
                    {SCHOOL_LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
                  </select>
                  <FieldError field="level" />
                </div>

                <div>
                  <Label>Field of Study</Label>
                  <input type="text" name="fieldOfStudy" value={formData.fieldOfStudy} onChange={handleChange}
                    placeholder="e.g. Software, Science Combination"
                    className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("fieldOfStudy")} {...focusHandlers("fieldOfStudy")} />
                </div>

                <div className="sm:col-span-2">
                  <Label required>Internship Track</Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {tracks.map((track) => {
                      const active = formData.internshipType === track.value;
                      return (
                        <button
                          type="button" key={track.id} onClick={() => handleChange({ target: { name: "internshipType", value: track.value } })}
                          className="cursor-pointer transition-colors duration-150"
                          style={{
                            padding: "8px 14px", border: `1px solid ${active ? ORG : inputBorder}`,
                            background: active ? "rgba(232,98,26,.12)" : inputBg,
                            color: active ? ORG : text2,
                            ...bc(12, 600, { letterSpacing: .5 }),
                          }}
                        >
                          {track.label}
                        </button>
                      );
                    })}
                  </div>
                  <FieldError field="internshipType" />
                </div>

                <div>
                  <Label required>Preferred Duration</Label>
                  <select name="period" value={formData.period} onChange={handleChange}
                    className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("period")} {...focusHandlers("period")}>
                    <option value="">Select duration…</option>
                    {DURATIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                  <FieldError field="period" />
                </div>

                <div>
                  <Label>Preferred Start Date</Label>
                  <input type="date" name="preferredStart" value={formData.preferredStart} onChange={handleChange}
                    className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("preferredStart")} {...focusHandlers("preferredStart")} />
                </div>
              </div>
            </div>

            {/* Section: Skills & Documents */}
            <div className="p-8 sm:p-10" style={{ background: cardBg, border: `1px solid ${border}` }}>
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 rounded flex items-center justify-center"
                  style={{ background: "rgba(232,98,26,.1)", border: "1px solid rgba(232,98,26,.25)" }}>
                  <FileText size={16} color={ORG} />
                </div>
                <h3 style={{ ...bb(26, { letterSpacing: 1, color: textC, lineHeight: 1 }) }}>SKILLS & DOCUMENTS</h3>
              </div>

              <div className="flex flex-col gap-5">
                <div>
                  <Label required>Key Skills</Label>
                  <input type="text" name="skills" value={formData.skills} onChange={handleChange}
                    placeholder="Python, Data Analysis, Figma, Public Speaking"
                    className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("skills")} {...focusHandlers("skills")} />
                  <FieldError field="skills" />
                </div>

                <div>
                  <Label>Portfolio / GitHub Link (optional)</Label>
                  <input type="text" name="portfolioUrl" value={formData.portfolioUrl} onChange={handleChange}
                    placeholder="github.com/yourhandle or yourportfolio.com"
                    className="w-full px-4 py-3 outline-none transition-colors duration-200"
                    style={inputStyle("portfolioUrl")} {...focusHandlers("portfolioUrl")} />
                </div>

                <div>
                  <Label required>Why do you want this internship?</Label>
                  <textarea name="coverLetter" value={formData.coverLetter} onChange={handleChange}
                    placeholder="Tell us why you're interested and what you hope to learn…" rows={5}
                    className="w-full px-4 py-3 outline-none transition-colors duration-200 resize-none"
                    style={inputStyle("coverLetter")} {...focusHandlers("coverLetter")} />
                  <FieldError field="coverLetter" />
                </div>

                <div>
                  <Label required>Resume / CV</Label>
                  <div
                    onClick={() => cvInputRef.current?.click()}
                    className="w-full px-4 py-3 cursor-pointer flex items-center gap-3"
                    style={{
                      border: `1px dashed ${errors.cv ? "#e84040" : "rgba(232,98,26,.4)"}`,
                      background: errors.cv ? "rgba(232,64,64,.05)" : "rgba(232,98,26,.05)",
                      color: text2,
                    }}
                  >
                    <Upload size={16} color={ORG} />
                    {cvFile ? <span style={{ color: textC, fontWeight: 600 }}>{cvFile.name}</span>
                      : <span>Upload resume or CV (PDF, DOC, DOCX)</span>}
                  </div>
                  <input ref={cvInputRef} type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleCv} />
                  <FieldError field="cv" />
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-4"
              style={{ background: cardBg, border: `1px solid ${border}` }}>
              <p className="flex items-center gap-2" style={{ ...ba(12, 400, { color: text3 }) }}>
                Your application is reviewed manually by our team.
              </p>
              <button
                type="submit" disabled={loading}
                className="btn-primary flex items-center justify-center gap-2 px-8 py-4 border-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                style={{ background: ORG, ...bb(16, { letterSpacing: 3, color: "#fff" }) }}
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Submitting…
                  </>
                ) : (
                  <>
                    <Send size={16} /> Submit Application
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
