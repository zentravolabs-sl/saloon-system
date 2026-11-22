"use client";


import { useToastError } from "@/lib/useToast";
import { useState, useEffect } from "react";
import {
  UserCheck,
  Search,
  Phone,
  Mail,
  Award,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

const PAGE_SIZE = 7;

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [spendPerPoint, setSpendPerPoint] = useState(100);
  const [loyaltyOpen, setLoyaltyOpen] = useState(false);
  const [loyaltyInput, setLoyaltyInput] = useState("100");
  const [loyaltyError, setLoyaltyError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ name: "", phone: "" });
  const [formError, setFormError] = useToastError();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<any | null>(null);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(
      `/api/customers?search=${encodeURIComponent(search)}&page=${page}&limit=${PAGE_SIZE}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.customers) setCustomers(data.customers);
        if (typeof data.total === "number") setTotal(data.total);
        if (typeof data.totalPages === "number") setTotalPages(data.totalPages);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, page, reload]);

  useEffect(() => {
    fetch("/api/loyalty/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.spendPerPoint) setSpendPerPoint(d.spendPerPoint);
      })
      .catch(() => {});
  }, []);

  const openLoyalty = () => {
    setLoyaltyInput(String(spendPerPoint));
    setLoyaltyError("");
    setLoyaltyOpen(true);
  };

  const handleLoyaltySave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setLoyaltyError("");
    try {
      const res = await fetch("/api/loyalty/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spendPerPoint: Number(loyaltyInput) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoyaltyError(data.error || "Failed to save");
        return;
      }
      setSpendPerPoint(data.spendPerPoint);
      setLoyaltyOpen(false);
      setReload((n) => n + 1);
    } finally {
      setSaving(false);
    }
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ name: "", phone: "" });
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (c: any) => {
    setEditing(c);
    setForm({ name: c.name, phone: c.phone });
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch(editing ? `/api/customers/${editing.id}` : "/api/customers", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name.trim(), phone: form.phone.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || "Failed to save customer");
        return;
      }
      setModalOpen(false);
      setReload((n) => n + 1);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/customers/${deleting.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteError(data.error || "Failed to delete customer");
        return;
      }
      setDeleting(null);
      if (customers.length === 1 && page > 1) setPage(page - 1);
      else setReload((n) => n + 1);
    } finally {
      setSaving(false);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const startRecord = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endRecord = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#0F172A] tracking-tight">
            Customer CRM Directory
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Track client spending, completed appointments, no-show history, and loyalty rewards.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search by name or phone..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder-[var(--text-muted)] focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>
          <button
            type="button"
            onClick={openLoyalty}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-500/30 bg-amber-500/10 text-[#D97706] text-xs font-bold whitespace-nowrap"
          >
            <Award className="w-4 h-4" /> Loyalty Settings
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8B5CF6] text-white text-xs font-bold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        </div>
      </div>

      {/* Customers Table */}
      <div className="rounded-2xl bg-white/95 shadow-[0_8px_24px_rgba(15,23,42,0.04)] border border-[#E2E8F0] overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-[var(--text-muted)] flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#8B5CF6]" />
            <span>Loading customers...</span>
          </div>
        ) : customers.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <UserCheck className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <p className="text-sm font-semibold text-[#0F172A]">No Customers Found</p>
            <p className="text-xs text-[var(--text-muted)]">
              Customer profiles are automatically established when appointments are booked.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-white/95 shadow-[0_8px_24px_rgba(15,23,42,0.04)] text-[var(--text-muted)] uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Total Bookings</th>
                    <th className="py-3 px-4">Completed</th>
                    <th className="py-3 px-4">No-Shows</th>
                    <th className="py-3 px-4">Total Spent</th>
                    <th className="py-3 px-4">Loyalty Points</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F1F5F9] shadow-[0_8px_24px_rgba(15,23,42,0.04)] transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#8B5CF6]/20 border border-[#8B5CF6]/30 flex items-center justify-center font-bold text-xs text-[#6D28D9]">
                            {c.name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-[#0F172A] block">{c.name}</span>
                            {c.notes && (
                              <span className="text-[10px] text-[var(--text-muted)] italic">
                                "{c.notes}"
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-[#0F172A]">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 font-medium">
                            <Phone className="w-3 h-3 text-[var(--text-muted)]" />
                            <span>{c.phone}</span>
                          </div>
                          {c.email && (
                            <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                              <Mail className="w-3 h-3 text-[var(--text-muted)]" />
                              <span>{c.email}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-[#0F172A]">
                        {c.totalBookings}
                      </td>

                      <td className="py-3.5 px-4 text-[#15803D] font-semibold">
                        {c.completedBookings}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={c.noShows > 0 ? "text-[#B91C1C] font-bold" : "text-[#64748B]"}>
                          {c.noShows}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-[#0F172A]">
                        LKR {c.totalSpend.toLocaleString()}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-[#D97706] font-bold text-[11px] border border-amber-500/20">
                          <Award className="w-3 h-3" />
                          <span>{c.loyaltyPoints} pts</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            title="Edit"
                            className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(c)}
                            title="Delete"
                            className="p-1.5 rounded-lg border border-red-200 bg-white text-[#B91C1C] hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC]/60 text-xs">
              <div className="text-[var(--text-muted)] font-medium">
                Showing <span className="font-bold text-[#0F172A]">{startRecord}</span> to{" "}
                <span className="font-bold text-[#0F172A]">{endRecord}</span> of{" "}
                <span className="font-bold text-[#0F172A]">{total}</span> customers
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1 || loading}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] font-semibold hover:bg-[#F1F5F9] disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                    .filter(
                      (p) =>
                        p === 1 ||
                        p === totalPages ||
                        Math.abs(p - page) <= 1
                    )
                    .reduce<(number | "ellipsis")[]>((acc, p, idx, arr) => {
                      if (idx > 0 && p - (arr[idx - 1] as number) > 1) {
                        acc.push("ellipsis");
                      }
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((item, idx) =>
                      item === "ellipsis" ? (
                        <span
                          key={`ellipsis-${idx}`}
                          className="px-1.5 text-[var(--text-muted)] select-none"
                        >
                          ...
                        </span>
                      ) : (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setPage(item)}
                          disabled={loading}
                          className={`min-w-[28px] h-7 px-2 rounded-lg font-bold text-xs transition-colors ${
                            page === item
                              ? "bg-[#8B5CF6] text-white shadow-sm"
                              : "bg-white border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F1F5F9]"
                          }`}
                        >
                          {item}
                        </button>
                      )
                    )}
                </div>

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages || loading}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] font-semibold hover:bg-[#F1F5F9] disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-[#0F172A]">
                {editing ? "Edit Customer" : "Add Customer"}
              </h2>
              <button type="button" onClick={closeModal} className="text-[var(--text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0F172A]">Customer Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0F172A]">Mobile Number</label>
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>
            {formError && <p className="text-xs text-[#B91C1C]">{formError}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeModal}
                className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#8B5CF6] text-white text-xs font-bold disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Loyalty Settings Modal */}
      {loyaltyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleLoyaltySave}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-[#0F172A]">Loyalty Point Settings</h2>
              <button type="button" onClick={() => setLoyaltyOpen(false)} className="text-[var(--text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0F172A]">
                Amount spent per 1 point (LKR)
              </label>
              <input
                required
                type="number"
                min="1"
                step="any"
                value={loyaltyInput}
                onChange={(e) => setLoyaltyInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#8B5CF6]"
              />
              <p className="text-[11px] text-[var(--text-muted)]">
                e.g. {Number(loyaltyInput) > 0 ? Number(loyaltyInput) * 5 : 500} LKR spent = 5 points
              </p>
            </div>
            {loyaltyError && <p className="text-xs text-[#B91C1C]">{loyaltyError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLoyaltyOpen(false)}
                className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#8B5CF6] text-white text-xs font-bold disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirm */}
      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h2 className="text-base font-black text-[#0F172A]">Delete Customer</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Delete <b>{deleting.name}</b> ({deleting.phone})? This cannot be undone.
            </p>
            {deleteError && <p className="text-xs text-[#B91C1C]">{deleteError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleting(null);
                  setDeleteError("");
                }}
                className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#B91C1C] text-white text-xs font-bold disabled:opacity-50"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
