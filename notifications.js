import { db } from "./js/firebase.js";
import {
    collection,
    limit,
    onSnapshot,
    orderBy,
    query,
    where
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const notificationList = document.getElementById("notificationList");
const notificationDot = document.querySelector(".notification-dot");

if (notificationList) {
    const notificationsQuery = query(
        collection(db, "notifications"),
        where("status", "==", "published"),
        orderBy("createdAt", "desc"),
        limit(3)
    );

    onSnapshot(notificationsQuery, snapshot => {
        notificationList.replaceChildren();

        if (notificationDot) {
            notificationDot.hidden = snapshot.empty;
        }

        if (snapshot.empty) {
            const emptyMessage = document.createElement("div");
            emptyMessage.className = "notification-drop-item";
            emptyMessage.textContent = "No notifications available.";
            notificationList.appendChild(emptyMessage);
            return;
        }

        snapshot.forEach(notification => {
            const data = notification.data();
            const item = document.createElement("div");
            item.className = "notification-drop-item";

            const icon = document.createElement("i");
            const iconName = data.type === "New Tool"
                ? "bi-stars"
                : data.type === "Website Update"
                    ? "bi-arrow-repeat"
                    : "bi-megaphone";
            icon.className = `bi ${iconName}`;

            const content = document.createElement("div");
            const title = document.createElement("strong");
            title.textContent = data.title || "SabkaMitra Update";

            const message = document.createElement("p");
            message.textContent = data.message || "";

            const category = document.createElement("small");
            category.textContent = data.type || "Announcement";
            content.append(title, message, category);

            if (data.createdAt?.toDate) {
                const date = document.createElement("small");
                date.textContent = ` • ${data.createdAt.toDate().toLocaleDateString("en-IN")}`;
                content.appendChild(date);
            }

            item.append(icon, content);
            notificationList.appendChild(item);
        });
    }, error => {
        console.error("Notification error:", error);
        notificationList.textContent =
            "Notifications could not be loaded. Please try again later.";
        if (notificationDot) {
            notificationDot.hidden = true;
        }
    });
}
