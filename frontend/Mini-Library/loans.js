// Display all books borrowed by the logged-in patron.
async function loadLoans() {
    const loansContainer = document.querySelector("#loans-container");
    const loanCount = document.querySelector("#loan-count");

    if (!loansContainer || !loanCount) {
        return;
    }

    loansContainer.textContent = "Loading your borrowed books...";

    try {
        const response = await fetch("/api/loans");
        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Unable to load loans."
            );
        }

        // Display the patron's current checkout count.
        loanCount.textContent =
            `Books checked out: ${result.count}`;

        loansContainer.replaceChildren();

        // Display a message if the patron has no books.
        if (result.loans.length === 0) {
            const empty = document.createElement("p");

            empty.textContent =
                "You have no books checked out.";

            loansContainer.append(empty);
            return;
        }

        // Create a card for each borrowed book.
        for (const loan of result.loans) {
            const card = document.createElement("article");
            card.className = "loan-card";

            const title = document.createElement("h3");
            title.textContent = loan.title;

            const due = document.createElement("p");
            due.textContent =
                `Due: ${String(loan.due_date).slice(0, 10)}`;

            const fee = document.createElement("p");

            if (Number(loan.overdue_days) > 0) {
                fee.textContent =
                    `Overdue ${loan.overdue_days} day(s). ` +
                    `Current charge: $${Number(loan.overdue_fee).toFixed(2)}`;
            } else {
                fee.textContent = "Not overdue";
            }

            // Create the Check In button.
            const button = document.createElement("button");

            button.className = "record-button";
            button.type = "button";
            button.textContent = "Check In";

            button.addEventListener("click", async () => {

                // Ask the patron to confirm the return.
                const confirmed = window.confirm(
                    `Return "${loan.title}"?`
                );

                if (!confirmed) {
                    return;
                }

                button.disabled = true;

                try {
                    // Send the return request to the backend.
                    const response = await fetch(
                        "/api/loans/checkin",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                bookId: loan.book_id
                            })
                        }
                    );

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            result.message || "Return failed."
                        );
                    }

                    // Display the return confirmation and charges.
                    window.alert(
                        `${result.message} ` +
                        `Overdue charges: $${result.overdueFee}`
                    );

                    // Refresh the list of borrowed books.
                    await loadLoans();

                } catch (error) {
                    window.alert(error.message);
                    button.disabled = false;
                }
            });

            card.append(title, due, fee, button);
            loansContainer.append(card);
        }

    } catch (error) {
        loanCount.textContent = "";
        loansContainer.textContent = error.message;
    }
}

window.loadPatronLoans = loadLoans;