const ADMIN_SUPPORT_PHONE = "2349161489807";

export function buildAdminSupportUrl(message) {
    return `https://wa.me/${ADMIN_SUPPORT_PHONE}?text=${encodeURIComponent(message)}`;
}
