
/* ==========================================
   GROUP B — CONSTELLATION DRAWING SYSTEM
========================================== */


/* 1. SVG ELEMENTS */

const SVG_NS = "http://www.w3.org/2000/svg";

const starfield =
    document.getElementById("starfield");

const backgroundLayer =
    document.getElementById("background-stars");

const referenceLayer =
    document.getElementById("reference-lines");

const userLayer =
    document.getElementById("user-lines");

const interactiveLayer =
    document.getElementById("interactive-stars");


/* 2. DRAWING VARIABLES */

let activeConstellation = null;

let selectedStar = null;

let userConnections = [];


/* ==========================================
   3. LOAD CONSTELLATION

   savedConnections allows previous drawings
   to be restored when revisiting a task.
========================================== */

function loadDrawing(

    constellation,

    showReference,

    savedConnections = []

) {

    activeConstellation = constellation;

    selectedStar = null;

    userConnections = [];


    /* Clear previous constellation */

    backgroundLayer.innerHTML = "";

    referenceLayer.innerHTML = "";

    userLayer.innerHTML = "";

    interactiveLayer.innerHTML = "";


    /* Draw background stars */

    const backgroundStars =
        constellation.backgroundStars || [];


    backgroundStars.forEach(star => {

        const circle =
            document.createElementNS(
                SVG_NS,
                "circle"
            );


        circle.setAttribute("cx", star.x);

        circle.setAttribute("cy", star.y);

        circle.setAttribute(
            "r",
            star.radius || 1.5
        );

        circle.setAttribute("fill", "#778092");

        circle.setAttribute("opacity", "0.65");

        circle.setAttribute(
            "pointer-events",
            "none"
        );


        backgroundLayer.appendChild(circle);

    });


    /* Draw Western reference lines */

    if (showReference) {

        constellation.westernLines.forEach(
            connection => {

                drawLine(

                    connection,

                    referenceLayer,

                    true

                );

            }
        );

    }


    /* Draw interactive stars */

    constellation.stars.forEach(star => {

        createInteractiveStar(star);

    });


    /* Restore previously saved drawing */

    restoreConnections(savedConnections);

}


/* ==========================================
   4. CREATE INTERACTIVE STARS
========================================== */

function createInteractiveStar(star) {

    const group =
        document.createElementNS(
            SVG_NS,
            "g"
        );


    group.setAttribute(
        "data-star-id",
        star.id
    );

    group.setAttribute(
        "class",
        "star-group"
    );

    group.style.cursor = "pointer";

    group.style.touchAction = "none";


    /* Invisible touch area */

    const hitbox =
        document.createElementNS(
            SVG_NS,
            "circle"
        );


    hitbox.setAttribute("cx", star.x);

    hitbox.setAttribute("cy", star.y);

    hitbox.setAttribute("r", "14");

    hitbox.setAttribute("fill", "transparent");

    hitbox.setAttribute(
        "pointer-events",
        "all"
    );


    /* Visible star */

    const circle =
        document.createElementNS(
            SVG_NS,
            "circle"
        );


    circle.setAttribute("cx", star.x);

    circle.setAttribute("cy", star.y);

    circle.setAttribute(
        "r",
        star.radius || 4
    );

    circle.setAttribute("fill", "#f2f1ee");

    circle.setAttribute("class", "star-dot");

    circle.setAttribute(
        "pointer-events",
        "none"
    );


    group.appendChild(hitbox);

    group.appendChild(circle);


    /* Mouse, touchscreen and Apple Pencil */

    group.addEventListener(
        "pointerdown",
        event => {

            event.preventDefault();

            selectStar(star.id);

        }
    );


    interactiveLayer.appendChild(group);

}


/* ==========================================
   5. SELECT STARS AND CREATE CONNECTIONS
========================================== */

function selectStar(starID) {

    if (!activeConstellation) {

        return;

    }


    /* Select first star */

    if (selectedStar === null) {

        selectedStar = starID;

        updateStarSelection();

        return;

    }


    /* Deselect when tapping the same star */

    if (String(selectedStar) === String(starID)) {

        selectedStar = null;

        updateStarSelection();

        return;

    }


    /* Create new connection */

    const connection = [

        selectedStar,

        starID

    ];


    const key =
        connectionKey(connection);


    /* Prevent duplicate connections */

    const alreadyExists =
        userConnections.some(
            existingConnection =>

                connectionKey(existingConnection) === key

        );


    if (!alreadyExists) {

        userConnections.push(connection);


        drawLine(

            connection,

            userLayer,

            false

        );

    }


    selectedStar = null;

    updateStarSelection();


    /* Notify experiment script of drawing changes */

    if (!alreadyExists) {

        notifyDrawingChanged();

    }

}


/* ==========================================
   6. DRAW CONNECTION LINE
========================================== */

function drawLine(

    connection,

    layer,

    isReference = false

) {

    if (!activeConstellation) {

        return;

    }


    const firstStar =
        activeConstellation.stars.find(
            star =>

                String(star.id) ===
                String(connection[0])

        );


    const secondStar =
        activeConstellation.stars.find(
            star =>

                String(star.id) ===
                String(connection[1])

        );


    if (!firstStar || !secondStar) {

        return;

    }


    const line =
        document.createElementNS(
            SVG_NS,
            "line"
        );


    line.setAttribute("x1", firstStar.x);

    line.setAttribute("y1", firstStar.y);

    line.setAttribute("x2", secondStar.x);

    line.setAttribute("y2", secondStar.y);


    /* Gold = Western reference */

    /* Blue = Participant drawing */

    line.setAttribute(

        "stroke",

        isReference
            ? "#d4ba83"
            : "#63b4ff"

    );


    line.setAttribute(

        "stroke-width",

        isReference
            ? "2"
            : "3.5"

    );


    line.setAttribute(

        "opacity",

        isReference
            ? "0.75"
            : "1"

    );


    line.setAttribute(
        "stroke-linecap",
        "round"
    );


    line.setAttribute(
        "pointer-events",
        "none"
    );


    line.setAttribute(

        "class",

        isReference
            ? "reference-line"
            : "user-line"

    );


    layer.appendChild(line);

}


/* ==========================================
   7. UPDATE SELECTED STAR APPEARANCE
========================================== */

function updateStarSelection() {

    if (!activeConstellation) {

        return;

    }


    const groups =
        interactiveLayer.querySelectorAll(
            ".star-group"
        );


    groups.forEach(group => {

        const starID =
            group.getAttribute("data-star-id");


        const star =
            activeConstellation.stars.find(
                item =>

                    String(item.id) ===
                    String(starID)

            );


        const circle =
            group.querySelector(".star-dot");


        if (!star || !circle) {

            return;

        }


        const isSelected =

            selectedStar !== null &&

            String(selectedStar) ===
            String(starID);


        circle.setAttribute(

            "fill",

            isSelected
                ? "#63b4ff"
                : "#f2f1ee"

        );


        circle.setAttribute(

            "r",

            isSelected
                ? 7
                : star.radius || 4

        );

    });

}


/* ==========================================
   8. REDRAW PARTICIPANT CONNECTIONS
========================================== */

function redrawUserLines() {

    userLayer.innerHTML = "";


    userConnections.forEach(connection => {

        drawLine(

            connection,

            userLayer,

            false

        );

    });

}


/* ==========================================
   9. RESTORE PREVIOUS DRAWING

   Used when:
   - Returning to a previous constellation
   - Resuming an unfinished session
   - Recovering saved participant progress
========================================== */

function restoreConnections(savedConnections = []) {

    if (!activeConstellation) {

        return;

    }


    selectedStar = null;

    userConnections = [];


    if (!Array.isArray(savedConnections)) {

        redrawUserLines();

        updateStarSelection();

        return;

    }


    /* Retrieve valid star identifiers */

    const validStars = new Map(

        activeConstellation.stars.map(star => [

            String(star.id),

            star.id

        ])

    );


    const restoredKeys = new Set();


    /* Validate and restore each connection */

    savedConnections.forEach(connection => {

        if (

            !Array.isArray(connection) ||

            connection.length !== 2

        ) {

            return;

        }


        const firstID =
            String(connection[0]);

        const secondID =
            String(connection[1]);


        /* Prevent invalid or self-connections */

        if (

            firstID === secondID ||

            !validStars.has(firstID) ||

            !validStars.has(secondID)

        ) {

            return;

        }


        const restoredConnection = [

            validStars.get(firstID),

            validStars.get(secondID)

        ];


        const key =
            connectionKey(restoredConnection);


        /* Prevent duplicate restored lines */

        if (restoredKeys.has(key)) {

            return;

        }


        restoredKeys.add(key);

        userConnections.push(restoredConnection);

    });


    /* Restore visual appearance */

    redrawUserLines();

    updateStarSelection();

}


/* ==========================================
   10. UNDO LAST CONNECTION
========================================== */

function undoConnection() {

    if (!activeConstellation) {

        return;

    }


    const hadConnections =
        userConnections.length > 0;


    if (hadConnections) {

        userConnections.pop();

    }


    selectedStar = null;


    redrawUserLines();

    updateStarSelection();


    if (hadConnections) {

        notifyDrawingChanged();

    }

}


/* ==========================================
   11. CLEAR PARTICIPANT DRAWING
========================================== */

function clearConnections() {

    if (!activeConstellation) {

        return;

    }


    const hadConnections =
        userConnections.length > 0;


    userConnections = [];

    selectedStar = null;


    redrawUserLines();

    updateStarSelection();


    if (hadConnections) {

        notifyDrawingChanged();

    }

}


/* ==========================================
   12. RETRIEVE PARTICIPANT CONNECTIONS

   Return a copy to protect the original
   drawing from accidental modification.
========================================== */

function getUserConnections() {

    return userConnections.map(connection => [

        connection[0],

        connection[1]

    ]);

}


/* ==========================================
   13. NOTIFY DRAWING CHANGES

   The experiment script will listen for
   this event and automatically save progress.
========================================== */

function notifyDrawingChanged() {

    if (!activeConstellation) {

        return;

    }


    starfield.dispatchEvent(

        new CustomEvent("drawingchange", {

            bubbles: true,

            detail: {

                constellationID:
                    activeConstellation.id,

                connections:
                    getUserConnections()

            }

        })

    );

}
