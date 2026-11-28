import { LeadsExportFilters, LeadsExportLead } from "@/config/api";
import { leadsService } from "@/services/leads";
import { buildLeadsExportFileName, buildLeadsWorkbook } from "./leadsWorkbook";

export async function fetchAllLeadsForExport(
  filters?: LeadsExportFilters,
): Promise<LeadsExportLead[]> {
  const response = await leadsService.getLeadsForExport(filters);
  return response.leads || [];
}

export async function exportLeadsToExcel(
  leads: LeadsExportLead[],
  options?: { dateRange?: { from?: string; to?: string } },
): Promise<string> {
  if (leads.length === 0) {
    throw new Error("لا توجد بيانات للتصدير");
  }

  const workbook = await buildLeadsWorkbook(leads);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const fileName = buildLeadsExportFileName(new Date(), options?.dateRange);
  const url = URL.createObjectURL(blob);

  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    URL.revokeObjectURL(url);
  }

  return fileName;
}
