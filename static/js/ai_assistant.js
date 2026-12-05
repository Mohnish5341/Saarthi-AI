document.addEventListener("DOMContentLoaded", () => {

    const chatForm =
        document.getElementById("chatForm");

    const chatInput =
        document.getElementById("chatInput");

    const chatMessages =
        document.getElementById("chatMessages");

    const voiceButton =
        document.getElementById("voiceButton");

    const attachmentButton =
        document.getElementById("attachmentButton");

    const chatFile =
        document.getElementById("chatFile");

    const attachmentPreview =
        document.getElementById("attachmentPreview");

    const newConversationBtn =
        document.getElementById("newConversationBtn");

    const sendButton =
        chatForm?.querySelector(".send-button");

    const processingIndicator =
        document.getElementById("processingIndicator");


    /* ==========================================
       IMAGE ELEMENTS
       ========================================== */

    const imageButton =
        document.getElementById("imageButton");

    const imageFile =
        document.getElementById("imageFile");


    /* ==========================================
       COMPLETE FILE ELEMENTS
       ========================================== */

    /*
     * HTML:
     *
     * id="fileUploadButton"
     * id="chatFile"
     */

    const fileButton =
        document.getElementById("fileUploadButton");

    const fileUpload =
        document.getElementById("chatFile");


    if (
        !chatForm ||
        !chatInput ||
        !chatMessages
    ) {
        return;
    }


    /* ==========================================
       UPLOAD LIMITS
       ========================================== */

    const MAX_FILES = 5;

    const MAX_IMAGES = 5;

    const MAX_FILE_SIZE =
        20 * 1024 * 1024;

    const MAX_IMAGE_SIZE =
        10 * 1024 * 1024;


    const allowedFileExtensions = [
        ".pdf",
        ".zip"
    ];


    const allowedImageTypes = [

        "image/png",
        "image/jpeg",
        "image/jpg"

    ];


    /* ==========================================
       AUDIO STATE
       ========================================== */

    let currentAudio = null;

    let currentSpeakButton = null;

    let selectedKnowledgeBase = [];

    let isProcessing = false;


    /* ==========================================
       IMAGE STATE
       ========================================== */

    /*
     * Each item:
     *
     * {
     *     file: File,
     *     dataUrl: "...",
     *     name: "image.png"
     * }
     */

    let selectedImages = [];


    /* ==========================================
       COMPLETE FILE STATE
       ========================================== */

    /*
     * Array of File objects.
     */

    let selectedFiles = [];


    /* ==========================================
       PAGE STATE
       ========================================== */

    const CHAT_STATE_KEY =
        "saarthiAiAssistantState";


    function saveChatState() {

        if (isProcessing) {
            return;
        }


        sessionStorage.setItem(
            CHAT_STATE_KEY,
            JSON.stringify({

                messages:
                    chatMessages.innerHTML,

                input:
                    chatInput.value,

                selectedKnowledgeBase:
                    selectedKnowledgeBase

            })
        );
    }


    function restoreChatState() {

        const savedState =
            sessionStorage.getItem(
                CHAT_STATE_KEY
            );


        if (!savedState) {
            return false;
        }


        try {

            const state =
                JSON.parse(savedState);


            if (state.messages) {

                chatMessages.innerHTML =
                    state.messages;

            }


            chatInput.value =
                state.input || "";


            selectedKnowledgeBase =
                Array.isArray(
                    state.selectedKnowledgeBase
                )
                    ? state.selectedKnowledgeBase
                    : [];


            updateAttachmentPreview();

            restoreSpeakButtons();


            return true;

        } catch (error) {

            console.error(
                "Could not restore AI Assistant state:",
                error
            );


            sessionStorage.removeItem(
                CHAT_STATE_KEY
            );


            return false;
        }
    }


    function restoreSpeakButtons() {

        const assistantMessages =
            chatMessages.querySelectorAll(
                ".assistant-message"
            );


        assistantMessages.forEach(message => {

            const speakButton =
                message.querySelector(
                    ".speak-button"
                );


            const bubble =
                message.querySelector(
                    ".message-bubble"
                );


            if (
                !speakButton ||
                !bubble
            ) {
                return;
            }


            const text =
                bubble.textContent;


            speakButton.addEventListener(
                "click",
                async () => {

                    if (
                        currentAudio &&
                        currentSpeakButton ===
                            speakButton
                    ) {

                        stopCurrentAudio();

                        return;
                    }


                    if (currentAudio) {
                        return;
                    }


                    await speakText(
                        text,
                        speakButton
                    );
                }
            );
        });
    }


    /* ==========================================
       PROCESSING STATE
       ========================================== */

    function setProcessingState(
        processing
    ) {

        isProcessing =
            processing;


        if (sendButton) {

            sendButton.disabled =
                processing;

        }


        chatInput.disabled =
            processing;


        if (processingIndicator) {

            processingIndicator.style.display =
                processing
                    ? "flex"
                    : "none";

        }


        if (processing) {

            chatInput.placeholder =
                "Processing...";

        } else {

            chatInput.placeholder =
                "Type your question...";

        }


        if (voiceButton) {

            voiceButton.disabled =
                processing;

        }


        if (attachmentButton) {

            attachmentButton.disabled =
                processing;

        }


        if (imageButton) {

            imageButton.disabled =
                processing;

        }


        if (fileButton) {

            fileButton.disabled =
                processing;

        }


        if (newConversationBtn) {

            newConversationBtn.disabled =
                processing;

        }
    }


    /* ==========================================
       RESET AUDIO BUTTON
       ========================================== */

    function resetAudioButton(button) {

        if (button) {

            button.textContent =
                "🔊";

            button.disabled =
                false;

            button.classList.remove(
                "playing"
            );
        }


        if (
            currentSpeakButton ===
            button
        ) {

            currentSpeakButton =
                null;

        }


        if (currentAudio) {

            currentAudio =
                null;

        }
    }


    /* ==========================================
       STOP CURRENT AUDIO
       ========================================== */

    function stopCurrentAudio() {

        if (currentAudio) {

            currentAudio.pause();

            currentAudio.currentTime =
                0;

            currentAudio =
                null;
        }


        if (currentSpeakButton) {

            currentSpeakButton.textContent =
                "🔊";

            currentSpeakButton.disabled =
                false;

            currentSpeakButton.classList.remove(
                "playing"
            );

            currentSpeakButton =
                null;
        }


        document
            .querySelectorAll(
                ".speak-button"
            )
            .forEach(button => {

                button.disabled =
                    false;

            });
    }


    /* ==========================================
       DISABLE OTHER SPEAKER BUTTONS
       ========================================== */

    function disableOtherSpeakButtons(
        activeButton
    ) {

        document
            .querySelectorAll(
                ".speak-button"
            )
            .forEach(button => {

                if (
                    button !==
                    activeButton
                ) {

                    button.disabled =
                        true;

                }
            });
    }


    /* ==========================================
       PLAY AUDIO
       ========================================== */

    async function playAudio(
        audioFile,
        speakButton
    ) {

        if (
            !audioFile ||
            !speakButton
        ) {
            return;
        }


        stopCurrentAudio();


        try {

            const audio =
                new Audio(audioFile);


            currentAudio =
                audio;

            currentSpeakButton =
                speakButton;


            speakButton.textContent =
                "⏹️";

            speakButton.disabled =
                false;

            speakButton.classList.add(
                "playing"
            );


            disableOtherSpeakButtons(
                speakButton
            );


            audio.onended = () => {

                if (
                    currentAudio ===
                    audio
                ) {

                    currentAudio =
                        null;

                }


                if (
                    currentSpeakButton ===
                    speakButton
                ) {

                    currentSpeakButton =
                        null;

                }


                speakButton.textContent =
                    "🔊";

                speakButton.disabled =
                    false;

                speakButton.classList.remove(
                    "playing"
                );


                document
                    .querySelectorAll(
                        ".speak-button"
                    )
                    .forEach(button => {

                        button.disabled =
                            false;

                    });
            };


            audio.onerror = () => {

                console.error(
                    "Could not play audio"
                );


                if (
                    currentAudio ===
                    audio
                ) {

                    currentAudio =
                        null;

                }


                if (
                    currentSpeakButton ===
                    speakButton
                ) {

                    currentSpeakButton =
                        null;

                }


                speakButton.textContent =
                    "🔊";

                speakButton.disabled =
                    false;

                speakButton.classList.remove(
                    "playing"
                );


                document
                    .querySelectorAll(
                        ".speak-button"
                    )
                    .forEach(button => {

                        button.disabled =
                            false;

                    });
            };


            await audio.play();

        } catch (error) {

            console.error(
                "Could not play voice response:",
                error
            );


            resetAudioButton(
                speakButton
            );


            document
                .querySelectorAll(
                    ".speak-button"
                )
                .forEach(button => {

                    button.disabled =
                        false;

                });
        }
    }


    /* ==========================================
       SPEAK TEXT
       ========================================== */

    async function speakText(
        text,
        speakButton
    ) {

        if (
            currentAudio &&
            currentSpeakButton ===
                speakButton
        ) {

            stopCurrentAudio();

            return;
        }


        if (currentAudio) {
            return;
        }


        try {

            speakButton.textContent =
                "⏳";

            speakButton.disabled =
                true;


            const response =
                await fetch(
                    "/api/text-to-speech",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body:
                            JSON.stringify({
                                text: text
                            })
                    }
                );


            const data =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    data.error ||
                    "Text-to-speech failed"
                );
            }


            if (!data.audio_file) {

                throw new Error(
                    "No audio file returned"
                );
            }


            await playAudio(
                data.audio_file,
                speakButton
            );

        } catch (error) {

            console.error(error);


            resetAudioButton(
                speakButton
            );


            document
                .querySelectorAll(
                    ".speak-button"
                )
                .forEach(button => {

                    button.disabled =
                        false;

                });
        }
    }


    /* ==========================================
       ADD MESSAGE
       ========================================== */

    function addMessage(
        text,
        type,
        autoPlayAudio = null,
        images = [],
        files = []
    ) {

        const message =
            document.createElement(
                "div"
            );


        message.className =
            `message ${type}-message`;


        /* ======================================
           ASSISTANT MESSAGE
           ====================================== */

        if (
            type ===
            "assistant"
        ) {

            message.innerHTML = `
                <div class="message-avatar">
                    S
                </div>

                <div class="message-content">

                    <div class="message-bubble"></div>

                    <button
                        type="button"
                        class="speak-button"
                        title="Speak">
                        🔊
                    </button>

                </div>
            `;


            const bubble =
                message.querySelector(
                    ".message-bubble"
                );


            bubble.textContent =
                text;


            const speakButton =
                message.querySelector(
                    ".speak-button"
                );


            speakButton.addEventListener(
                "click",
                async () => {

                    if (
                        currentAudio &&
                        currentSpeakButton ===
                            speakButton
                    ) {

                        stopCurrentAudio();

                        return;
                    }


                    if (currentAudio) {
                        return;
                    }


                    await speakText(
                        text,
                        speakButton
                    );
                }
            );


            chatMessages.appendChild(
                message
            );


            chatMessages.scrollTop =
                chatMessages.scrollHeight;


            saveChatState();


            if (autoPlayAudio) {

                playAudio(
                    autoPlayAudio,
                    speakButton
                );
            }


            return speakButton;
        }


        /* ======================================
           USER MESSAGE
           ====================================== */

        message.innerHTML = `
            <div class="message-bubble"></div>
        `;


        const userBubble =
            message.querySelector(
                ".message-bubble"
            );


        /* ======================================
           USER IMAGES
           ====================================== */

        if (
            Array.isArray(images) &&
            images.length > 0
        ) {

            images.forEach(image => {

                const imageElement =
                    document.createElement(
                        "img"
                    );


                imageElement.src =
                    image.dataUrl || image;


                imageElement.alt =
                    image.name ||
                    "Uploaded image";


                imageElement.style.maxWidth =
                    "240px";

                imageElement.style.maxHeight =
                    "240px";

                imageElement.style.width =
                    "auto";

                imageElement.style.height =
                    "auto";

                imageElement.style.display =
                    "block";

                imageElement.style.borderRadius =
                    "8px";

                imageElement.style.objectFit =
                    "contain";

                imageElement.style.marginBottom =
                    "8px";


                userBubble.appendChild(
                    imageElement
                );
            });
        }


        /* ======================================
           USER FILES
           ====================================== */

        if (
            Array.isArray(files) &&
            files.length > 0
        ) {

            const fileContainer =
                document.createElement(
                    "div"
                );


            fileContainer.style.display =
                "flex";

            fileContainer.style.flexWrap =
                "wrap";

            fileContainer.style.gap =
                "6px";

            fileContainer.style.marginBottom =
                text ? "8px" : "0";


            files.forEach(file => {

                const fileChip =
                    document.createElement(
                        "div"
                    );


                fileChip.textContent =
                    `📄 ${file.name}`;


                fileChip.style.padding =
                    "6px 8px";

                fileChip.style.borderRadius =
                    "7px";

                fileChip.style.background =
                    "rgba(255,255,255,.10)";

                fileChip.style.fontSize =
                    "12px";

                fileChip.style.wordBreak =
                    "break-word";


                fileContainer.appendChild(
                    fileChip
                );
            });


            userBubble.appendChild(
                fileContainer
            );
        }


        /* ======================================
           USER TEXT
           ====================================== */

        if (text) {

            const textElement =
                document.createElement(
                    "div"
                );


            textElement.textContent =
                text;


            userBubble.appendChild(
                textElement
            );
        }


        chatMessages.appendChild(
            message
        );


        chatMessages.scrollTop =
            chatMessages.scrollHeight;


        saveChatState();
    }


    /* ==========================================
       VOICE STATE
       ========================================== */

    let mediaRecorder = null;

    let audioChunks = [];

    let isRecording = false;

    let recordingStream = null;

    let audioContext = null;

    let analyser = null;

    let animationFrame = null;

    let isVoiceMessage = false;


    /* ==========================================
       VOICE WAVE
       ========================================== */

    function createVoiceWave() {

        let wave =
            document.getElementById(
                "voiceWave"
            );


        if (wave) {

            if (
                wave.children.length ===
                0
            ) {

                for (
                    let i = 0;
                    i < 32;
                    i++
                ) {

                    const bar =
                        document.createElement(
                            "span"
                        );


                    wave.appendChild(
                        bar
                    );
                }
            }


            return wave;
        }


        const inputWrapper =
            document.querySelector(
                ".chat-input-wrapper"
            );


        if (!inputWrapper) {
            return null;
        }


        wave =
            document.createElement(
                "div"
            );


        wave.id =
            "voiceWave";


        wave.className =
            "voice-wave";


        for (
            let i = 0;
            i < 32;
            i++
        ) {

            const bar =
                document.createElement(
                    "span"
                );


            wave.appendChild(
                bar
            );
        }


        inputWrapper.appendChild(
            wave
        );


        return wave;
    }


    /* ==========================================
       START WAVEFORM
       ========================================== */

    function startWaveform(
        stream
    ) {

        const wave =
            createVoiceWave();


        if (!wave) {
            return;
        }


        const bars =
            wave.querySelectorAll(
                "span"
            );


        wave.style.display =
            "flex";


        chatInput.style.color =
            "transparent";

        chatInput.style.caretColor =
            "transparent";


        audioContext =
            new (
                window.AudioContext ||
                window.webkitAudioContext
            )();


        const source =
            audioContext
                .createMediaStreamSource(
                    stream
                );


        analyser =
            audioContext
                .createAnalyser();


        analyser.fftSize =
            128;


        analyser.smoothingTimeConstant =
            0.75;


        source.connect(
            analyser
        );


        const frequencyData =
            new Uint8Array(
                analyser.frequencyBinCount
            );


        function updateWave() {

            if (!isRecording) {
                return;
            }


            analyser.getByteFrequencyData(
                frequencyData
            );


            const dataLength =
                frequencyData.length;


            bars.forEach(
                (bar, index) => {

                    const dataIndex =
                        Math.floor(
                            index *
                            dataLength /
                            bars.length
                        );


                    const value =
                        frequencyData[
                            dataIndex
                        ];


                    const height =
                        4 +
                        (value / 255) *
                        32;


                    bar.style.height =
                        `${height}px`;
                }
            );


            animationFrame =
                requestAnimationFrame(
                    updateWave
                );
        }


        updateWave();
    }


    /* ==========================================
       STOP WAVEFORM
       ========================================== */

    function stopWaveform() {

        if (animationFrame) {

            cancelAnimationFrame(
                animationFrame
            );


            animationFrame =
                null;
        }


        const wave =
            document.getElementById(
                "voiceWave"
            );


        if (wave) {

            wave.style.display =
                "none";


            wave
                .querySelectorAll(
                    "span"
                )
                .forEach(bar => {

                    bar.style.height =
                        "4px";

                });
        }


        chatInput.style.color =
            "";

        chatInput.style.caretColor =
            "";


        if (audioContext) {

            audioContext.close();

            audioContext =
                null;
        }


        analyser =
            null;
    }


    /* ==========================================
       HIDE ATTACHMENT PREVIEW
       ========================================== */

    function hideAttachmentPreview() {

        if (attachmentPreview) {

            attachmentPreview.innerHTML =
                "";

        }
    }


    /* ==========================================
       UPDATE ATTACHMENT PREVIEW
       ========================================== */

    function updateAttachmentPreview() {

        if (!attachmentPreview) {
            return;
        }


        const hasKnowledge =
            selectedKnowledgeBase.length > 0;


        const hasFiles =
            selectedFiles.length > 0;


        const hasImages =
            selectedImages.length > 0;


        if (
            !hasKnowledge &&
            !hasFiles &&
            !hasImages
        ) {

            attachmentPreview.innerHTML =
                "";

            return;
        }


        const attachmentList =
            document.createElement(
                "div"
            );


        attachmentList.className =
            "attachment-list";


        /* ======================================
           KNOWLEDGE BASE
           ====================================== */

        if (hasKnowledge) {

            const knowledgeIndicator =
                document.createElement(
                    "div"
                );


            knowledgeIndicator.className =
                "knowledge-attached-indicator";


            knowledgeIndicator.innerHTML = `
                <span class="knowledge-attached-icon">
                    📎
                </span>

                <span class="knowledge-attached-text">
                    ${
                        selectedKnowledgeBase.length === 1
                            ? escapeHtml(
                                selectedKnowledgeBase[0]
                                    .file_name
                              )
                            : `${selectedKnowledgeBase.length} knowledge documents attached`
                    }
                </span>
            `;


            attachmentList.appendChild(
                knowledgeIndicator
            );
        }


        /* ======================================
           COMPLETE FILES
           ====================================== */

        selectedFiles.forEach(
            (file, index) => {

                const fileIndicator =
                    document.createElement(
                        "div"
                    );


                fileIndicator.className =
                    "file-attached-indicator";


                fileIndicator.innerHTML = `
                    <span class="file-attached-icon">
                        📄
                    </span>

                    <span class="file-attached-text">
                        ${escapeHtml(file.name)}
                    </span>

                    <button
                        type="button"
                        class="remove-image-button"
                        data-remove-file="${index}"
                        title="Remove file">

                        ×

                    </button>
                `;


                attachmentList.appendChild(
                    fileIndicator
                );
            }
        );


        /* ======================================
           IMAGES
           ====================================== */

        selectedImages.forEach(
            (image, index) => {

                const imageIndicator =
                    document.createElement(
                        "div"
                    );


                imageIndicator.className =
                    "image-attached-indicator";


                imageIndicator.innerHTML = `
                    <img
                        src="${image.dataUrl}"
                        class="image-preview-thumbnail"
                        alt="Selected image">

                    <span class="image-attached-text">
                        ${escapeHtml(image.name)}
                    </span>

                    <button
                        type="button"
                        class="remove-image-button"
                        data-remove-image="${index}"
                        title="Remove image">

                        ×

                    </button>
                `;


                attachmentList.appendChild(
                    imageIndicator
                );
            }
        );


        attachmentPreview.innerHTML =
            "";


        attachmentPreview.appendChild(
            attachmentList
        );


        /* ======================================
           REMOVE FILE EVENTS
           ====================================== */

        attachmentPreview
            .querySelectorAll(
                "[data-remove-file]"
            )
            .forEach(button => {

                button.addEventListener(
                    "click",
                    () => {

                        const index =
                            Number(
                                button.dataset
                                    .removeFile
                            );


                        removeSelectedFile(
                            index
                        );
                    }
                );
            });


        /* ======================================
           REMOVE IMAGE EVENTS
           ====================================== */

        attachmentPreview
            .querySelectorAll(
                "[data-remove-image]"
            )
            .forEach(button => {

                button.addEventListener(
                    "click",
                    () => {

                        const index =
                            Number(
                                button.dataset
                                    .removeImage
                            );


                        removeSelectedImage(
                            index
                        );
                    }
                );
            });
    }


    /* ==========================================
       REMOVE SELECTED IMAGE
       ========================================== */

    function removeSelectedImage(
        index
    ) {

        if (
            index < 0 ||
            index >= selectedImages.length
        ) {
            return;
        }


        selectedImages.splice(
            index,
            1
        );


        if (imageFile) {

            imageFile.value =
                "";

        }


        updateAttachmentPreview();
    }


    /* ==========================================
       REMOVE SELECTED FILE
       ========================================== */

    function removeSelectedFile(
        index
    ) {

        if (
            index < 0 ||
            index >= selectedFiles.length
        ) {
            return;
        }


        selectedFiles.splice(
            index,
            1
        );


        if (fileUpload) {

            fileUpload.value =
                "";

        }


        updateAttachmentPreview();
    }


    /* ==========================================
       CHECK DUPLICATE FILE
       ========================================== */

    function isDuplicateFile(
        file
    ) {

        return selectedFiles.some(
            existingFile =>

                existingFile.name ===
                    file.name &&

                existingFile.size ===
                    file.size &&

                existingFile.lastModified ===
                    file.lastModified
        );
    }


    /* ==========================================
       CHECK DUPLICATE IMAGE
       ========================================== */

    function isDuplicateImage(
        file
    ) {

        return selectedImages.some(
            image =>

                image.file.name ===
                    file.name &&

                image.file.size ===
                    file.size &&

                image.file.lastModified ===
                    file.lastModified
        );
    }


    /* ==========================================
       IMAGE UPLOAD
       ========================================== */

    if (
        imageButton &&
        imageFile
    ) {

        imageButton.addEventListener(
            "click",
            () => {

                if (isProcessing) {
                    return;
                }


                if (
                    selectedImages.length >=
                    MAX_IMAGES
                ) {

                    alert(
                        `You can upload a maximum of ${MAX_IMAGES} images.`
                    );


                    return;
                }


                imageFile.click();
            }
        );


        imageFile.addEventListener(
            "change",
            () => {

                const files =
                    Array.from(
                        imageFile.files || []
                    );


                if (!files.length) {
                    return;
                }


                const remainingSlots =
                    MAX_IMAGES -
                    selectedImages.length;


                if (
                    remainingSlots <=
                    0
                ) {

                    alert(
                        `You can upload a maximum of ${MAX_IMAGES} images.`
                    );


                    imageFile.value =
                        "";


                    return;
                }


                const filesToProcess =
                    files.slice(
                        0,
                        remainingSlots
                    );


                if (
                    files.length >
                    remainingSlots
                ) {

                    alert(
                        `Only ${remainingSlots} more image(s) can be added. Maximum is ${MAX_IMAGES}.`
                    );
                }


                filesToProcess.forEach(
                    file => {

                        /* ==============================
                           TYPE VALIDATION
                           ============================== */

                        if (
                            !allowedImageTypes.includes(
                                file.type
                            )
                        ) {

                            alert(
                                `${file.name}: Please select a PNG, JPG, JPEG, or WebP image.`
                            );


                            return;
                        }


                        /* ==============================
                           SIZE VALIDATION
                           ============================== */

                        if (
                            file.size >
                            MAX_IMAGE_SIZE
                        ) {

                            alert(
                                `${file.name}: Image size must be less than 10 MB.`
                            );


                            return;
                        }


                        /* ==============================
                           DUPLICATE VALIDATION
                           ============================== */

                        if (
                            isDuplicateImage(
                                file
                            )
                        ) {

                            alert(
                                `${file.name} is already selected.`
                            );


                            return;
                        }


                        /* ==============================
                           READ IMAGE
                           ============================== */

                        const reader =
                            new FileReader();


                        reader.onload =
                            () => {

                                selectedImages.push({

                                    file:
                                        file,

                                    dataUrl:
                                        reader.result,

                                    name:
                                        file.name

                                });


                                updateAttachmentPreview();
                            };


                        reader.onerror =
                            () => {

                                console.error(
                                    "Could not read image:",
                                    file.name
                                );


                                alert(
                                    `Could not read ${file.name}.`
                                );
                            };


                        reader.readAsDataURL(
                            file
                        );
                    }
                );


                /*
                 * Clear input so user can select
                 * more images later.
                 *
                 * The actual files are stored in
                 * selectedImages.
                 */

                imageFile.value =
                    "";
            }
        );
    }


    /* ==========================================
       COMPLETE FILE UPLOAD
       ========================================== */

    if (
        fileButton &&
        fileUpload
    ) {

        fileButton.addEventListener(
            "click",
            () => {

                if (isProcessing) {
                    return;
                }


                if (
                    selectedFiles.length >=
                    MAX_FILES
                ) {

                    alert(
                        `You can upload a maximum of ${MAX_FILES} files.`
                    );


                    return;
                }


                fileUpload.click();
            }
        );


        fileUpload.addEventListener(
            "change",
            () => {

                const files =
                    Array.from(
                        fileUpload.files || []
                    );


                if (!files.length) {
                    return;
                }


                const remainingSlots =
                    MAX_FILES -
                    selectedFiles.length;


                if (
                    remainingSlots <=
                    0
                ) {

                    alert(
                        `You can upload a maximum of ${MAX_FILES} files.`
                    );


                    fileUpload.value =
                        "";


                    return;
                }


                const filesToProcess =
                    files.slice(
                        0,
                        remainingSlots
                    );


                if (
                    files.length >
                    remainingSlots
                ) {

                    alert(
                        `Only ${remainingSlots} more file(s) can be added. Maximum is ${MAX_FILES}.`
                    );
                }


                filesToProcess.forEach(
                    file => {

                        /* ==============================
                           EXTENSION VALIDATION
                           ============================== */

                        const fileName =
                            file.name.toLowerCase();


                        const isAllowed =
                            allowedFileExtensions.some(
                                extension =>
                                    fileName.endsWith(
                                        extension
                                    )
                            );


                        if (!isAllowed) {

                            alert(
                                `${file.name}: Please select a PDF, TXT, MD, DOC, DOCX, CSV, XLSX, or XLS file.`
                            );


                            return;
                        }


                        /* ==============================
                           SIZE VALIDATION
                           ============================== */

                        if (
                            file.size >
                            MAX_FILE_SIZE
                        ) {

                            alert(
                                `${file.name}: File size must be less than 20 MB.`
                            );


                            return;
                        }


                        /* ==============================
                           DUPLICATE VALIDATION
                           ============================== */

                        if (
                            isDuplicateFile(
                                file
                            )
                        ) {

                            alert(
                                `${file.name} is already selected.`
                            );


                            return;
                        }


                        /* ==============================
                           ADD FILE
                           ============================== */

                        selectedFiles.push(
                            file
                        );
                    }
                );


                updateAttachmentPreview();


                /*
                 * Clear input so user can select
                 * more files later.
                 *
                 * The actual files are stored in
                 * selectedFiles.
                 */

                fileUpload.value =
                    "";
            }
        );
    }


    /* ==========================================
       SEND MESSAGE
       ========================================== */

    async function send() {

        if (isProcessing) {
            return;
        }


        let text =
            chatInput.value.trim();


        if (isRecording) {

            text =
                await stopRecording();


            if (!text) {
                return;
            }


            isVoiceMessage =
                true;
        }


        const hasAttachments =
            selectedImages.length > 0 ||
            selectedFiles.length > 0 ||
            selectedKnowledgeBase.length > 0;


        if (
            !text &&
            !hasAttachments
        ) {
            return;
        }


        if (
            text ===
            "Transcribing..."
        ) {
            return;
        }


        const voiceMessage =
            isVoiceMessage;


        const imagesToSend =
            [...selectedImages];


        const filesToSend =
            [...selectedFiles];


        const knowledgeToSend =
            [...selectedKnowledgeBase];


        /* ======================================
           HIDE ATTACHMENT PREVIEW
           ====================================== */

        hideAttachmentPreview();


        addMessage(
            text,
            "user",
            null,
            imagesToSend,
            filesToSend
        );


        chatInput.value =
            "";


        setProcessingState(
            true
        );


        try {

            const formData =
                new FormData();


            formData.append(
                "message",
                text
            );


            formData.append(
                "voice",
                String(
                    voiceMessage
                )
            );


            formData.append(
                "knowledge_base",
                JSON.stringify(
                    knowledgeToSend
                )
            );


            imagesToSend.forEach(
                image => {

                    formData.append(
                        "image",
                        JSON.stringify({

                            name:
                                image.name,

                            type:
                                image.file.type,

                            data:
                                image.dataUrl

                        })
                    );
                }
            );


            filesToSend.forEach(
                file => {

                    formData.append(
                        "file",
                        file,
                        file.name
                    );
                }
            );


            const response =
                await fetch(
                    "/api/chat",
                    {
                        method: "POST",
                        body: formData
                    }
                );


            const data =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    data.error ||
                    "Something went wrong"
                );
            }


            console.log(
                "Chat response:",
                data
            );


            addMessage(
                data.response,
                "assistant",
                null
            );


            if (
                voiceMessage &&
                data.audio_file
            ) {

                const assistantMessages =
                    chatMessages.querySelectorAll(
                        ".assistant-message"
                    );


                const lastAssistantMessage =
                    assistantMessages[
                        assistantMessages.length - 1
                    ];


                const speakButton =
                    lastAssistantMessage?.querySelector(
                        ".speak-button"
                    );


                if (speakButton) {

                    await playAudio(
                        data.audio_file,
                        speakButton
                    );
                }
            }

        } catch (error) {

            console.error(
                error
            );


            addMessage(
                "Sorry, I could not process your request.",
                "assistant"
            );

        } finally {

            isVoiceMessage =
                false;


            selectedImages =
                [];


            if (imageFile) {

                imageFile.value =
                    "";

            }


            selectedFiles =
                [];


            if (fileUpload) {

                fileUpload.value =
                    "";

            }


            updateAttachmentPreview();


            setProcessingState(
                false
            );


            saveChatState();


            chatInput.focus();
        }
    }


    window.send =
        send;


    /* ==========================================
       FORM SUBMIT
       ========================================== */

    chatForm.addEventListener(
        "submit",
        event => {

            event.preventDefault();


            if (isProcessing) {
                return;
            }


            send();
        }
    );


    /* ==========================================
       NEW CONVERSATION
       ========================================== */

    if (newConversationBtn) {

        newConversationBtn.addEventListener(
            "click",
            () => {

                if (isProcessing) {
                    return;
                }


                stopCurrentAudio();


                /* ==================================
                   STOP RECORDING
                   ================================== */

                if (isRecording) {

                    if (mediaRecorder) {

                        mediaRecorder.stop();

                    }


                    if (recordingStream) {

                        recordingStream
                            .getTracks()
                            .forEach(
                                track =>
                                    track.stop()
                            );


                        recordingStream =
                            null;
                    }


                    isRecording =
                        false;


                    stopWaveform();
                }


                /* ==================================
                   RESET CHAT
                   ================================== */

                chatMessages.innerHTML = `
                    <div class="message assistant-message">

                        <div class="message-avatar">
                            S
                        </div>

                        <div class="message-content">

                            <div class="message-bubble">
                                Namaste! 🙏
                                I am SAARTHI.
                                How can I help you today?
                            </div>

                            <button
                                type="button"
                                class="speak-button"
                                title="Speak">

                                🔊

                            </button>

                        </div>

                    </div>
                `;


                const welcomeMessage =
                    "Namaste! 🙏 I am SAARTHI. How can I help you today?";


                const speakButton =
                    chatMessages.querySelector(
                        ".speak-button"
                    );


                if (speakButton) {

                    speakButton.addEventListener(
                        "click",
                        async () => {

                            if (
                                currentAudio &&
                                currentSpeakButton ===
                                    speakButton
                            ) {

                                stopCurrentAudio();

                                return;
                            }


                            if (currentAudio) {
                                return;
                            }


                            await speakText(
                                welcomeMessage,
                                speakButton
                            );
                        }
                    );
                }


                chatInput.value =
                    "";


                /* ==================================
                   CLEAR OLD FILE INPUT
                   ================================== */

                if (chatFile) {

                    chatFile.value =
                        "";

                }


                /* ==================================
                   CLEAR IMAGES
                   ================================== */

                selectedImages =
                    [];


                if (imageFile) {

                    imageFile.value =
                        "";

                }


                /* ==================================
                   CLEAR COMPLETE FILES
                   ================================== */

                selectedFiles =
                    [];


                if (fileUpload) {

                    fileUpload.value =
                        "";

                }


                /* ==================================
                   CLEAR RAG
                   ================================== */

                selectedKnowledgeBase =
                    [];


                updateAttachmentPreview();


                sessionStorage.removeItem(
                    CHAT_STATE_KEY
                );


                chatInput.focus();
            }
        );
    }


    /* ==========================================
       QUICK ACTIONS
       ========================================== */

    document
        .querySelectorAll(
            ".quick-actions button"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    if (isProcessing) {
                        return;
                    }


                    chatInput.value =
                        button.dataset.prompt ||
                        "";


                    chatInput.focus();
                }
            );
        });


    /* ==========================================
       START RECORDING
       ========================================== */

    async function startRecording() {

        if (isProcessing) {
            return;
        }


        try {

            recordingStream =
                await navigator
                    .mediaDevices
                    .getUserMedia({
                        audio: true
                    });


            audioChunks =
                [];


            mediaRecorder =
                new MediaRecorder(
                    recordingStream
                );


            mediaRecorder.ondataavailable =
                event => {

                    if (
                        event.data.size >
                        0
                    ) {

                        audioChunks.push(
                            event.data
                        );
                    }
                };


            mediaRecorder.start();


            isRecording =
                true;


            voiceButton.textContent =
                "⏹";


            voiceButton.title =
                "Stop recording";


            voiceButton.classList.add(
                "recording"
            );


            chatInput.value =
                "";


            startWaveform(
                recordingStream
            );

        } catch (error) {

            console.error(
                error
            );


            addMessage(
                "Could not access the microphone.",
                "assistant"
            );
        }
    }


    /* ==========================================
       STOP RECORDING
       ========================================== */

    function stopRecording() {

        return new Promise(
            resolve => {

                if (
                    !mediaRecorder ||
                    !isRecording
                ) {

                    resolve("");

                    return;
                }


                mediaRecorder.onstop =
                    async () => {

                        console.log(
                            "Recording stopped"
                        );


                        const audioBlob =
                            new Blob(
                                audioChunks,
                                {
                                    type:
                                        "audio/webm"
                                }
                            );


                        console.log(
                            "Audio chunks:",
                            audioChunks.length
                        );


                        console.log(
                            "Audio size:",
                            audioBlob.size
                        );


                        if (
                            recordingStream
                        ) {

                            recordingStream
                                .getTracks()
                                .forEach(
                                    track =>
                                        track.stop()
                                );


                            recordingStream =
                                null;
                        }


                        stopWaveform();


                        voiceButton.textContent =
                            "🎙";


                        voiceButton.title =
                            "Voice input";


                        voiceButton.classList.remove(
                            "recording"
                        );


                        isRecording =
                            false;


                        chatInput.value =
                            "Transcribing...";


                        const text =
                            await processVoice(
                                audioBlob
                            );


                        resolve(text);
                    };


                mediaRecorder.stop();
            }
        );
    }


    /* ==========================================
       PROCESS VOICE
       ========================================== */

    async function processVoice(
        audioBlob
    ) {

        try {

            const formData =
                new FormData();


            formData.append(
                "audio",
                audioBlob,
                "recording.webm"
            );


            chatInput.value =
                "Transcribing...";


            const sttResponse =
                await fetch(
                    "/api/speech-to-text",
                    {
                        method: "POST",
                        body: formData
                    }
                );


            const sttData =
                await sttResponse.json();


            if (!sttResponse.ok) {

                throw new Error(
                    sttData.error ||
                    "Speech-to-text failed"
                );
            }


            const text =
                (
                    sttData.text ||
                    ""
                ).trim();


            console.log(
                "Transcript:",
                text
            );


            isVoiceMessage =
                true;


            chatInput.value =
                text;


            chatInput.focus();


            return text;

        } catch (error) {

            console.error(
                error
            );


            chatInput.value =
                "";


            isVoiceMessage =
                false;


            addMessage(
                "Sorry, I could not process your voice.",
                "assistant"
            );


            return "";
        }
    }


    /* ==========================================
       VOICE BUTTON
       ========================================== */

    if (voiceButton) {

        voiceButton.addEventListener(
            "click",
            async () => {

                if (isProcessing) {
                    return;
                }


                if (isRecording) {

                    const text =
                        await stopRecording();


                    if (text) {

                        chatInput.value =
                            text;


                        chatInput.focus();
                    }


                    return;
                }


                await startRecording();
            }
        );
    }


    /* ==========================================
       KNOWLEDGE BASE ATTACHMENT
       ========================================== */

    if (
        attachmentButton &&
        attachmentPreview
    ) {

        attachmentButton.addEventListener(
            "click",
            async () => {

                if (isProcessing) {
                    return;
                }


                await showKnowledgeBase();
            }
        );
    }


    /* ==========================================
       KNOWLEDGE BASE
       ========================================== */

    async function showKnowledgeBase() {

        try {

            attachmentPreview.innerHTML = `
                <div class="knowledge-selector">

                    <div class="knowledge-selector-title">
                        Select Knowledge Base
                    </div>

                    <div class="knowledge-selector-loading">
                        Loading documents...
                    </div>

                </div>
            `;


            const response =
                await fetch(
                    "/api/documents?category=public"
                );


            const result =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    result.error ||
                    "Could not load knowledge base"
                );
            }


            const documents =
                result.documents ||
                [];


            if (
                documents.length ===
                0
            ) {

                attachmentPreview.innerHTML = `
                    <div class="knowledge-selector">

                        <div class="knowledge-selector-title">
                            Select Knowledge Base
                        </div>

                        <div class="knowledge-selector-empty">
                            No knowledge documents available.
                        </div>

                        <button
                            type="button"
                            class="add-knowledge-button"
                            id="addKnowledgeButton">

                            + Add Knowledge

                        </button>

                    </div>
                `;


                const addKnowledgeButton =
                    document.getElementById(
                        "addKnowledgeButton"
                    );


                if (addKnowledgeButton) {

                    addKnowledgeButton.addEventListener(
                        "click",
                        () => {

                            window.location.href =
                                "/knowledge-base";
                        }
                    );
                }


                return;
            }


            renderKnowledgeBaseSelector(
                documents
            );

        } catch (error) {

            console.error(
                "Knowledge Base Error:",
                error
            );


            attachmentPreview.innerHTML = `
                <div class="knowledge-selector">

                    <div class="knowledge-selector-title">
                        Select Knowledge Base
                    </div>

                    <div class="knowledge-selector-empty">
                        Could not load knowledge base.
                    </div>

                </div>
            `;
        }
    }


    /* ==========================================
       RENDER KNOWLEDGE BASE SELECTOR
       ========================================== */

    function renderKnowledgeBaseSelector(
        documents
    ) {

        attachmentPreview.innerHTML = `
            <div class="knowledge-selector">

                <div class="knowledge-selector-title">
                    Select Knowledge Base
                </div>

                <div class="knowledge-document-list">

                    ${documents.map(
                        doc => {

                            const isSelected =
                                selectedKnowledgeBase.some(
                                    item =>
                                        String(
                                            item.file_id
                                        ) ===
                                        String(
                                            doc.id
                                        )
                                );


                            return `
                                <label
                                    class="knowledge-document"
                                    data-id="${escapeHtml(
                                        doc.id
                                    )}">

                                    <input
                                        type="checkbox"
                                        class="knowledge-document-checkbox"
                                        data-id="${escapeHtml(
                                            doc.id
                                        )}"
                                        data-name="${escapeHtml(
                                            doc.file_name
                                        )}"
                                        data-category="${escapeHtml(
                                            doc.category
                                        )}"
                                        ${
                                            isSelected
                                                ? "checked"
                                                : ""
                                        }>

                                    <span class="knowledge-document-icon">
                                        📄
                                    </span>

                                    <span class="knowledge-document-name">
                                        ${escapeHtml(
                                            doc.file_name
                                        )}
                                    </span>

                                </label>
                            `;
                        }
                    ).join("")}

                </div>


                <button
                    type="button"
                    class="add-knowledge-button"
                    id="doneKnowledgeButton">

                    Done

                </button>

            </div>
        `;


        attachmentPreview
            .querySelectorAll(
                ".knowledge-document-checkbox"
            )
            .forEach(
                checkbox => {

                    checkbox.addEventListener(
                        "change",
                        () => {

                            const fileId =
                                checkbox.dataset.id;


                            const fileName =
                                checkbox.dataset.name;


                            const category =
                                checkbox.dataset.category;


                            if (
                                checkbox.checked
                            ) {

                                const alreadySelected =
                                    selectedKnowledgeBase.some(
                                        item =>
                                            String(
                                                item.file_id
                                            ) ===
                                            String(
                                                fileId
                                            )
                                    );


                                if (
                                    !alreadySelected
                                ) {

                                    selectedKnowledgeBase.push({

                                        file_id:
                                            fileId,

                                        file_name:
                                            fileName,

                                        category:
                                            category

                                    });
                                }

                            } else {

                                selectedKnowledgeBase =
                                    selectedKnowledgeBase.filter(
                                        item =>
                                            String(
                                                item.file_id
                                            ) !==
                                            String(
                                                fileId
                                            )
                                    );
                            }


                            console.log(
                                "Selected Knowledge Base:",
                                selectedKnowledgeBase
                            );


                            saveChatState();
                        }
                    );
                }
            );


        const doneButton =
            document.getElementById(
                "doneKnowledgeButton"
            );


        if (doneButton) {

            doneButton.addEventListener(
                "click",
                () => {

                    updateAttachmentPreview();


                    saveChatState();


                    console.log(
                        "Final selected Knowledge Base:",
                        selectedKnowledgeBase
                    );
                }
            );
        }
    }


    /* ==========================================
       ESCAPE HTML
       ========================================== */

    function escapeHtml(
        value
    ) {

        const div =
            document.createElement(
                "div"
            );


        div.textContent =
            value ?? "";


        return div.innerHTML;
    }


    /* ==========================================
       QUERY FROM HOME PAGE
       ========================================== */

    const params =
        new URLSearchParams(
            window.location.search
        );


    const query =
        params.get("q");


    const savedState =
        sessionStorage.getItem(
            CHAT_STATE_KEY
        );


    let restoredState =
        false;


    if (savedState) {

        restoredState =
            restoreChatState();
    }


    if (query) {

        const savedQuery =
            sessionStorage.getItem(
                "saarthiAiLastQuery"
            );


        if (
            savedQuery !==
            query
        ) {

            sessionStorage.setItem(
                "saarthiAiLastQuery",
                query
            );


            chatInput.value =
                query;


            send();
        }

    } else if (
        !restoredState
    ) {

        saveChatState();
    }


    /* ==========================================
       SAVE STATE BEFORE LEAVING PAGE
       ========================================== */

    window.addEventListener(
        "beforeunload",
        () => {

            if (!isProcessing) {

                saveChatState();

            }
        }
    );

});