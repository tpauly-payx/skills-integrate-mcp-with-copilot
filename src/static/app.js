document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const signupDialog = document.getElementById("signup-dialog");
  const activityName = document.getElementById("signup-activity-name");
  const emailInput = document.getElementById("email");
  const dialogMessage = document.getElementById("dialog-message");
  let selectedActivity = null;
  let messageTimeout;

  function showMessage(element, text, type) {
    element.textContent = text;
    element.className = `message ${type}`;

    if (element === messageDiv) {
      clearTimeout(messageTimeout);
      messageTimeout = setTimeout(() => {
        element.classList.add("hidden");
      }, 5000);
    }
  }

  function createActivityCard(name, details) {
    const card = document.createElement("article");
    card.className = "activity-card";

    const title = document.createElement("h4");
    title.textContent = name;

    const description = document.createElement("p");
    description.className = "activity-description";
    description.textContent = details.description;

    const schedule = document.createElement("p");
    schedule.innerHTML = "<strong>Schedule:</strong> ";
    schedule.append(document.createTextNode(details.schedule));

    const spotsLeft = details.max_participants - details.participants.length;
    const availability = document.createElement("p");
    availability.className = "availability";
    availability.textContent = `${spotsLeft} spots left`;

    const registerButton = document.createElement("button");
    registerButton.type = "button";
    registerButton.className = "register-button";
    registerButton.dataset.action = "register";
    registerButton.dataset.activity = name;
    registerButton.textContent = "Register student";

    const participants = document.createElement("div");
    participants.className = "participants-section";
    const participantsHeading = document.createElement("h5");
    participantsHeading.textContent = "Participants";
    participants.append(participantsHeading);

    if (details.participants.length === 0) {
      const emptyState = document.createElement("p");
      emptyState.className = "empty-state";
      emptyState.textContent = "No participants yet";
      participants.append(emptyState);
    } else {
      const participantList = document.createElement("ul");
      participantList.className = "participants-list";
      details.participants.forEach((email) => {
        const item = document.createElement("li");
        const participantEmail = document.createElement("span");
        participantEmail.className = "participant-email";
        participantEmail.textContent = email;

        const unregisterButton = document.createElement("button");
        unregisterButton.type = "button";
        unregisterButton.className = "unregister-button";
        unregisterButton.dataset.action = "unregister";
        unregisterButton.dataset.activity = name;
        unregisterButton.dataset.email = email;
        unregisterButton.setAttribute(
          "aria-label",
          `Unregister ${email} from ${name}`
        );
        unregisterButton.textContent = "Unregister";

        item.append(participantEmail, unregisterButton);
        participantList.append(item);
      });
      participants.append(participantList);
    }

    card.append(
      title,
      description,
      schedule,
      availability,
      registerButton,
      participants
    );
    return card;
  }

  async function fetchActivities() {
    activitiesList.setAttribute("aria-busy", "true");
    try {
      const response = await fetch("/activities");
      if (!response.ok) {
        throw new Error("Unable to load activities.");
      }

      const activities = await response.json();
      const cards = Object.entries(activities).map(([name, details]) =>
        createActivityCard(name, details)
      );
      if (cards.length === 0) {
        const emptyState = document.createElement("p");
        emptyState.className = "empty-state";
        emptyState.textContent = "No activities are available right now.";
        cards.push(emptyState);
      }
      activitiesList.replaceChildren(...cards);
    } catch (error) {
      const errorMessage = document.createElement("p");
      errorMessage.className = "empty-state";
      errorMessage.textContent = "Failed to load activities. Please try again later.";
      activitiesList.replaceChildren(errorMessage);
      console.error("Error fetching activities:", error);
    } finally {
      activitiesList.setAttribute("aria-busy", "false");
    }
  }

  async function handleUnregister(button) {
    const activity = button.dataset.activity;
    const email = button.dataset.email;
    button.disabled = true;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/unregister?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Unable to unregister student.");
      }

      showMessage(messageDiv, result.message, "success");
      await fetchActivities();
    } catch (error) {
      showMessage(messageDiv, error.message, "error");
      console.error("Error unregistering:", error);
    } finally {
      button.disabled = false;
    }
  }

  activitiesList.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }

    if (button.dataset.action === "register") {
      selectedActivity = button.dataset.activity;
      activityName.textContent = selectedActivity;
      dialogMessage.className = "message hidden";
      signupForm.reset();
      signupDialog.showModal();
      emailInput.focus();
    } else if (button.dataset.action === "unregister") {
      handleUnregister(button);
    }
  });

  document.getElementById("close-signup").addEventListener("click", () => {
    signupDialog.close();
  });
  document.getElementById("cancel-signup").addEventListener("click", () => {
    signupDialog.close();
  });
  signupDialog.addEventListener("close", () => {
    selectedActivity = null;
    signupForm.reset();
    dialogMessage.className = "message hidden";
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!selectedActivity) {
      return;
    }

    const submitButton = signupForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    dialogMessage.className = "message hidden";

    try {
      const email = emailInput.value.trim();
      const response = await fetch(
        `/activities/${encodeURIComponent(selectedActivity)}/signup?email=${encodeURIComponent(email)}`,
        { method: "POST" }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Unable to register student.");
      }

      signupDialog.close();
      showMessage(messageDiv, result.message, "success");
      await fetchActivities();
    } catch (error) {
      showMessage(dialogMessage, error.message, "error");
      console.error("Error registering student:", error);
    } finally {
      submitButton.disabled = false;
    }
  });

  fetchActivities();
});
