document.addEventListener("DOMContentLoaded", () => {

    const knowledgeFiles =
        document.getElementById("knowledgeFiles");

    const documentList =
        document.getElementById("documentList");

    const documentCount =
        document.getElementById("documentCount");


    if (!knowledgeFiles) {
        return;
    }


    let documents = [];


    const allowedFileExtensions = [
        ".pdf",
        ".jpg",
        ".jpeg",
        ".png",
        ".zip"
    ];


    // =========================================
    // LOAD DOCUMENTS
    // =========================================

    loadDocuments();


    // =========================================
    // FILE UPLOAD
    // =========================================

    knowledgeFiles.addEventListener(
        "change",
        async () => {

            // -----------------------------------------
            // DON'T ALLOW UPLOAD IF ALREADY PROCESSING
            // -----------------------------------------

            const existingProcessing =
                localStorage.getItem(
                    "knowledgeBaseProcessing"
                );


            if (existingProcessing) {

                knowledgeFiles.value = "";

                return;
            }


            const selectedFiles =
                Array.from(
                    knowledgeFiles.files
                );


            if (selectedFiles.length === 0) {
                return;
            }


            // -----------------------------------------
            // ONLY ONE FILE
            // -----------------------------------------

            const file =
                selectedFiles[0];


            // -----------------------------------------
            // VALIDATE FILE TYPE
            // -----------------------------------------

            const fileName =
                file.name.toLowerCase();

            const isAllowed =
                allowedFileExtensions.some(
                    extension =>
                        fileName.endsWith(extension)
                );


            if (!isAllowed) {

                alert(
                    "Only PDF, JPG, JPEG, PNG, and ZIP files are allowed."
                );

                knowledgeFiles.value = "";

                return;
            }


            // -----------------------------------------
            // DISABLE UPLOAD
            // -----------------------------------------

            knowledgeFiles.disabled =
                true;


            // -----------------------------------------
            // SAVE PROCESSING STATE
            // -----------------------------------------

            const processingDocument = {
                name: file.name,
                status: "Processing..."
            };


            localStorage.setItem(
                "knowledgeBaseProcessing",
                JSON.stringify(
                    processingDocument
                )
            );


            // -----------------------------------------
            // SHOW PROCESSING DOCUMENT
            // -----------------------------------------

            documents.push({
                id: "processing",
                name: file.name,
                processing: true,
                status: "Processing..."
            });


            renderDocuments();


            // -----------------------------------------
            // PREPARE FORM DATA
            // -----------------------------------------

            const formData =
                new FormData();


            formData.append(
                "file",
                file
            );


            formData.append(
                "category",
                "public"
            );


            try {

                // =========================================
                // CALL BACKEND
                // =========================================

                const response =
                    await fetch(
                        "/api/save-document",
                        {
                            method: "POST",
                            body: formData
                        }
                    );


                const result =
                    await response.json();


                // =========================================
                // PROCESSING COMPLETED
                // =========================================

                if (response.ok) {

                    /*
                     * Backend has completed the document.
                     *
                     * Remove temporary processing state.
                     */

                    localStorage.removeItem(
                        "knowledgeBaseProcessing"
                    );


                    /*
                     * Refresh the page.
                     *
                     * The page will call /api/documents
                     * again and load the complete list
                     * from the backend.
                     */

                    window.location.reload();

                    return;
                }


                // =========================================
                // SERVER ERROR
                // =========================================

                alert(
                    `Error uploading ${file.name}: ${result.error}`
                );


                localStorage.removeItem(
                    "knowledgeBaseProcessing"
                );


                documents =
                    documents.filter(
                        doc =>
                            !doc.processing
                    );


                renderDocuments();


                knowledgeFiles.disabled =
                    false;


            } catch (error) {

                console.error(
                    "Upload Error:",
                    error
                );


                /*
                 * Keep processing state.
                 *
                 * We don't know whether the backend
                 * is still processing the document.
                 */

                knowledgeFiles.disabled =
                    true;
            }


            knowledgeFiles.value = "";

        }
    );


    // =========================================
    // LOAD DOCUMENTS FROM BACKEND
    // =========================================

    async function loadDocuments() {

        try {

            const response =
                await fetch(
                    "/api/documents?category=public"
                );


            const result =
                await response.json();


            if (!response.ok) {

                console.error(
                    "Error loading documents:",
                    result.error
                );

                return;
            }


            // =========================================
            // LOAD ALL EXISTING DOCUMENTS
            // =========================================

            documents =
                result.documents.map(
                    doc => ({
                        id: doc.id,
                        name: doc.file_name,
                        processing: false
                    })
                );


            // =========================================
            // CHECK LOCAL PROCESSING STATE
            // =========================================

            const savedProcessing =
                localStorage.getItem(
                    "knowledgeBaseProcessing"
                );


            if (savedProcessing) {

                try {

                    const processingDocument =
                        JSON.parse(
                            savedProcessing
                        );


                    /*
                     * Add the processing document
                     * AFTER the existing documents.
                     */

                    documents.push({
                        id: "processing",
                        name:
                            processingDocument.name,
                        processing: true,
                        status:
                            processingDocument.status ||
                            "Processing..."
                    });


                    // Don't allow another upload
                    knowledgeFiles.disabled =
                        true;


                } catch (error) {

                    console.error(
                        "Invalid processing state:",
                        error
                    );


                    localStorage.removeItem(
                        "knowledgeBaseProcessing"
                    );
                }
            }


            renderDocuments();


        } catch (error) {

            console.error(
                "Error loading documents:",
                error
            );
        }
    }


    // =========================================
    // RENDER DOCUMENTS
    // =========================================

    function renderDocuments() {

        const completedCount =
            documents.filter(
                doc =>
                    !doc.processing
            ).length;


        documentCount.textContent =
            `${completedCount} document${completedCount === 1 ? "" : "s"}`;


        if (documents.length === 0) {

            documentList.innerHTML = `
                <div class="empty-documents">

                    <div>
                        ◈
                    </div>

                    <strong>
                        No documents yet
                    </strong>

                    <p>
                        Add documents to start
                        building your RAG knowledge base.
                    </p>

                </div>
            `;

            return;
        }


        documentList.innerHTML =
            documents.map(
                doc => {

                    // =========================================
                    // PROCESSING DOCUMENT
                    // =========================================

                    if (doc.processing) {

                        return `
                            <div class="kb-document-row">

                                <span>
                                    📄 ${escapeHtml(
                                        doc.name
                                    )}
                                </span>

                                <span>
                                    ⏳ ${escapeHtml(
                                        doc.status
                                    )}
                                </span>

                            </div>
                        `;
                    }


                    // =========================================
                    // EXISTING / COMPLETED DOCUMENT
                    // =========================================

                    return `
                        <div class="kb-document-row">

                            <span>
                                📄 ${escapeHtml(
                                    doc.name
                                )}
                            </span>

                            <button
                                class="kb-delete"
                                data-id="${doc.id}"
                                data-name="${escapeHtml(
                                    doc.name
                                )}">

                                Delete

                            </button>

                        </div>
                    `;
                }
            ).join("");


        // =========================================
        // DELETE HANDLERS
        // =========================================

        documentList
            .querySelectorAll(".kb-delete")
            .forEach(
                button => {

                    button.addEventListener(
                        "click",
                        async () => {

                            const fileName =
                                button.dataset.name;


                            button.disabled =
                                true;


                            button.textContent =
                                "Deleting...";


                            try {

                                const response =
                                    await fetch(
                                        "/api/delete-document",
                                        {
                                            method:
                                                "DELETE",

                                            headers: {
                                                "Content-Type":
                                                    "application/json"
                                            },

                                            body:
                                                JSON.stringify({
                                                    file_name:
                                                        fileName,

                                                    category:
                                                        "public"
                                                })
                                        }
                                    );


                                const result =
                                    await response.json();


                                if (response.ok) {

                                    /*
                                     * Reload the page so the
                                     * document list comes again
                                     * from the backend.
                                     */

                                    window.location.reload();

                                    return;
                                }


                                alert(
                                    `Error deleting ${fileName}: ${result.error}`
                                );


                                button.disabled =
                                    false;


                                button.textContent =
                                    "Delete";


                            } catch (error) {

                                console.error(
                                    "Delete Error:",
                                    error
                                );


                                alert(
                                    `Delete failed for ${fileName}`
                                );


                                button.disabled =
                                    false;


                                button.textContent =
                                    "Delete";
                            }
                        }
                    );
                }
            );
    }


    // =========================================
    // ESCAPE HTML
    // =========================================

    function escapeHtml(value) {

        const div =
            document.createElement(
                "div"
            );


        div.textContent =
            value;


        return div.innerHTML;
    }

});