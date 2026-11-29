"""Eris Unity's handbook: checked facts about Unity 6 so she teaches it right.

CORE goes with every turn in Eris Unity (in the cached part of the prompt, so it costs
next to nothing after the first time): the editor, C# basics, what changed in Unity 6,
and common errors. PAGES are one per lesson, plus a few extra topics. Each task gets the
page for the lesson you're on and any page your question mentions ("prefab", "navmesh").

Only well-established facts. Where Unity versions differ, the page says so and tells her
to read the screen: a wrong menu path taught as fact is worse than none."""
import re

from . import config

# Unity's window title ends with its version: "... - Unity 6.3 LTS (6000.3.2f1) <DX12>"
_VERSION = re.compile(r"\b(6\d{3}\.\d+\.\d+[abfp]\d+|20\d\d\.\d+\.\d+[abfp]\d+)\b")


def version_in(title):
    """The editor version in a Unity window title ("6000.3.2f1"), or ""."""
    found = _VERSION.search(title or "")
    return found.group(1) if found else ""


def about_version():
    """For the AI: which Unity they use and where its docs are ("" until she's seen Unity)."""
    ver = config.UNITY_VERSION
    if not ver:
        return ("Their Unity version isn't known yet: they install whatever Unity Hub "
                "recommends (a Unity 6 version).")
    major, minor = ver.split(".")[:2]
    name = f"Unity 6.{minor}" if major.startswith("6") and len(major) == 4 else f"Unity {major}.{minor}"
    return (f"They use {name} ({ver}), seen in Unity's title bar. Teach for that version. Its "
            f"manual: docs.unity3d.com/{major}.{minor}/Documentation/Manual/ and scripting "
            f"reference: docs.unity3d.com/{major}.{minor}/Documentation/ScriptReference/.")

CORE = """Unity handbook (Unity 6, checked facts; when the screen differs, the screen wins: \
menu names shift between versions, so read the real menu before naming an item).

The editor:
- Hierarchy: the objects in the open scene. Inspector: the selected object's components. \
Project: the files in Assets. Console: messages and errors (Window > General > Console, \
Ctrl+Shift+C). Scene view: where you build. Game view: what the player sees.
- Scene view: hold the right mouse button and use WASD to fly (Q down, E up, Shift faster); \
Alt + left drag orbits; middle drag pans; scroll zooms; F frames the selected object \
(double-clicking it in the Hierarchy does too).
- Tools: W move, E rotate, R scale, T rect, Q the hand. Ctrl+D duplicates. Align an object \
with the view: GameObject > Align With View (Ctrl+Shift+F).
- Play: the button at the top centre (Ctrl+P). Changes made in Play mode are LOST when \
you stop, a classic beginner trap. Save the scene with Ctrl+S.
- Add a component: select the object, then Add Component at the bottom of the Inspector, \
and type its name.

C# scripts:
- Create one: Project window > right-click > Create > Scripting > MonoBehaviour Script (Unity \
6). Name it right away: the class name must match the file name exactly, or Unity can't add \
it to an object.
- Attach it by dragging it onto the object, or Add Component and type its name.
- Awake runs first, then Start once, Update every frame, FixedUpdate at a fixed rate (for \
physics), LateUpdate after every Update (for cameras).
- Public fields and private fields marked [SerializeField] show in the Inspector. Inspector \
values override the defaults in the code.
- C# is case-sensitive; every statement ends with ;. Multiply movement by Time.deltaTime so \
speed doesn't depend on frame rate. Debug.Log("...") prints to the Console.
- Get another component with GetComponent<T>(); cache it in Awake or Start, not every frame.
- Compare tags with other.CompareTag("Player").

Changed in Unity 6 (old tutorials still show the old names):
- Rigidbody.velocity is now linearVelocity (Rigidbody2D too); damping is linearDamping.
- FindObjectOfType is obsolete: use FindAnyObjectByType (or FindFirstObjectByType).
- Input: new projects use the Input System package. The old Input.GetAxis / GetKey throw \
"InvalidOperationException: You are trying to read Input using the UnityEngine.Input \
class..." when Active Input Handling (Edit > Project Settings > Player > Other Settings) is \
set to Input System Package (New). Teach the Input System; "Both" works as a stopgap.
- Building: File > Build Profiles (was File > Build Settings).
- Cinemachine 3: the namespace is Unity.Cinemachine and the camera component is \
CinemachineCamera (was CinemachineVirtualCamera).

The editor in more detail (Unity 6):
- Top toolbar: Play / Pause / Step in the centre; account and cloud on the left; Layers and \
Layout dropdowns on the right.
- Menu bar: File, Edit, Assets, GameObject, Component, Services, Jobs, Window, Help. In Unity \
6.3 the GameObject menu has 2D Object, 3D Object, Effects, Light, Audio, Video, UI (Canvas), \
AI, UI Toolkit, Rendering, Volume and Camera.
- Scene view: the Tools overlay (move, rotate, scale...) floats on its left; the view \
options bar (2D, lighting, audio, effects, gizmos) along its top; the orientation gizmo top \
right. The ` key (backtick) over the Scene view shows the overlay menu.
- Hierarchy and Project windows: the + button at the top left creates things (same as \
right-click). Drag an object onto another in the Hierarchy to make it a child.
- Inspector: each component's header has an enable checkbox, its name, a ? help button and a \
⋮ menu (Reset, Remove Component, Copy / Paste Component Values). The padlock at the top \
right keeps the Inspector on one object.
- Console: Clear, Collapse and Error Pause on its bar; the three counters at the right \
filter messages, warnings and errors.
- Edit > Project Settings is for this game (Player, Physics, Input, Quality, Tags and \
Layers); Edit > Preferences is for the editor itself.

Choosing the best way (do it the way Unity developers do, and say in one short line why \
when it isn't obvious; if they ask for a worse way, do theirs but mention the better one once):
- A walking character: CharacterController (exact, no bouncing). A Rigidbody only when \
physics should push it (a ball, a vehicle), moved in FixedUpdate.
- Input: the Input System and the project's input actions asset (the PlayerInput component \
or InputSystem.actions), not the old Input class.
- A camera that follows: Cinemachine, not a hand-written follow script.
- Blocking out levels and simple buildings: ProBuilder (a package). Landscapes: Terrain.
- Anything used more than once (trees, enemies, pickups): a prefab, spawned with \
Instantiate. Lots of short-lived copies (bullets): UnityEngine.Pool.ObjectPool.
- Linking objects: a [SerializeField] field set in the Inspector, or GetComponent cached in \
Awake; never GameObject.Find in Update.
- Scripts telling each other things: a direct reference or a C# event, not SendMessage.
- Game data (items, dialogue, quests): ScriptableObjects. Saving the game: JSON in \
Application.persistentDataPath; PlayerPrefs only for small settings.
- Delays and sequences: a coroutine (or Unity 6's Awaitable). Cutscenes: Timeline \
(Window > Sequencing > Timeline).
- In-game UI: a Canvas (uGUI) with TextMeshPro, which most tutorials use; UI Toolkit is \
Unity's newer system, fine for menus.
- Characters animating: the Animator with parameters and blend trees.
- NPCs finding their way: AI Navigation (NavMeshSurface + NavMeshAgent).
- Materials in URP: the Universal Render Pipeline/Lit shader. A moving sun (day/night): \
realtime light; a scene that never changes: baked lighting.
- Which things hit what: Layers and the collision matrix (Project Settings > Physics).
- Keep Update light: no searching or allocating there every frame.
- In code, prefer the simplest thing that's correct and fast: cached references, events \
over checking every frame, one clear script per job (movement, health, interaction) rather \
than one giant script.

Common errors (box the red line in the Console; double-clicking it opens the script at \
the line):
- CS1002 "; expected": a missing semicolon at the end of the line it names (or the line \
before).
- CS0103 "The name X does not exist in the current context": a typo, wrong capital letter, \
or a variable declared somewhere else.
- CS0246 "The type or namespace name X could not be found": a missing using line (e.g. using \
UnityEngine.InputSystem;) or a missing package.
- CS1061 "X does not contain a definition for Y": a typo, the wrong type, or an old Unity \
name (e.g. velocity).
- CS0029 "Cannot implicitly convert type": e.g. putting a Vector3 where a float goes.
- NullReferenceException: a field never set in the Inspector, or GetComponent found nothing. \
Check the object the error names.
- UnassignedReferenceException: a field shown in the Inspector is still empty: drag the \
object into it.
- "All compiler errors have to be fixed before you can enter playmode": fix the red errors \
first; nothing new runs until they're gone.
- "Can't add script component ... the script class can't be found": the file and class \
names differ, or there's a compile error."""

PAGES = {
    "tour": ("editor hierarchy inspector gizmo layout transform", """\
- Window > General lists the main windows; Window > Layouts > Default resets a messy layout.
- Create a test object: GameObject > 3D Object > Cube. Its Transform holds Position, Rotation \
and Scale; every object has one.
- The Scene view gizmo (top right) switches views; clicking its centre toggles perspective \
and isometric."""),
    "project": ("project unity hub template urp scene folder git", """\
- Install the editor Unity Hub recommends (Installs > Install Editor; the recommended one \
is the latest LTS, built for stability). Keep one project on one version: upgrading mid-way \
can break things, so back up (commit) first and only upgrade for a reason.
- Unity Hub > Projects > New project. Templates: Universal 3D uses URP (the Universal Render \
Pipeline), the right choice for most open worlds on PC.
- New scene: File > New Scene; save it with File > Save As into Assets/Scenes. Create folders \
with Project window > right-click > Create > Folder.
- Back up from day one: Git with a Unity .gitignore (or Unity Version Control). Never put \
the Library folder in version control; Unity rebuilds it."""),
    "terrain": ("terrain sculpt hills paint texture layer height", """\
- Create: GameObject > 3D Object > Terrain. The tools are in its Inspector: Create \
Neighbor Terrains, Paint Terrain, Paint Trees, Paint Details, Terrain Settings.
- Paint Terrain has a dropdown: Raise or Lower Terrain (click raises, Shift+click lowers), \
Set Height, Smooth Height, Paint Texture, Stamp Terrain, Paint Holes.
- Paint Texture needs a Terrain Layer first: Edit Terrain Layers > Create Layer, then pick \
a texture. The first layer covers the whole terrain.
- Size and resolution: Terrain Settings > Mesh Resolution (Terrain Width / Length)."""),
    "move": ("move walk player charactercontroller input wasd script", """\
- The player: a Capsule with a CharacterController (remove its Capsule Collider: the \
CharacterController is its collider).
- CharacterController.Move(motion) moves by that amount this frame, sliding along walls. It \
applies NO gravity; add your own. SimpleMove adds gravity but ignores vertical speed (no \
jumping), so Move is what you'll grow into.
- Reading input (Input System, needs using UnityEngine.InputSystem;): the project-wide \
actions asset has a Player map with Move, Look, Jump and more (check the asset in Assets: \
names vary). Store the action once: moveAction = InputSystem.actions.FindAction("Move"); \
then each frame moveAction.ReadValue<Vector2>() gives x (A/D) and y (W/S).
- Turn Vector2 into a direction: new Vector3(input.x, 0, input.y); relative to the player: \
transform.right * input.x + transform.forward * input.y.
- Quick key check without actions: Keyboard.current.eKey.wasPressedThisFrame."""),
    "camera": ("camera cinemachine follow third person orbit mouse", """\
- Install: Window > Package Manager > Unity Registry > Cinemachine (Unity 6 uses Cinemachine \
3). The Main Camera gets a CinemachineBrain automatically.
- Create one: GameObject > Cinemachine > Targeted Cameras > FreeLook Camera (orbits with the \
mouse) or Third Person Aim Camera. Set its Tracking Target to the player.
- Cinemachine 3 puts the behaviours on the camera itself as components (e.g. Orbital Follow, \
Rotation Composer, Cinemachine Input Axis Controller for mouse input).
- Moving relative to the camera: use the camera's forward with y set to 0, normalised."""),
    "jump": ("jump gravity fall ground grounded velocity", """\
- Keep a vertical speed variable: each frame velocity.y += gravity * Time.deltaTime (gravity \
around -9.81, or stronger for snappier games), then Move by velocity * Time.deltaTime.
- controller.isGrounded is true after a Move pushed into the ground; when grounded, reset \
velocity.y to a small negative number (like -2) so it stays grounded.
- Jump height h: velocity.y = Mathf.Sqrt(h * -2f * gravity).
- jumpAction.WasPressedThisFrame() is true only on the frame the key goes down."""),
    "prefabs": ("prefab variant tree rock asset store licence", """\
- Make one: drag an object from the Hierarchy into the Project window (blue cube icon). Edit \
it by double-clicking; Overrides (top of the Inspector) applies or reverts per-instance \
changes.
- Prefab variant: Project window > right-click the prefab > Create > Prefab Variant.
- Terrain trees: Paint Trees > Edit Trees > Add Tree, choose a prefab, then paint. For \
collisions the tree prefab needs a collider and the Terrain Collider's Enable Tree \
Colliders must be on.
- Asset Store / packs: check the licence lets you use them in a commercial game."""),
    "daynight": ("day night sun light skybox cycle", """\
- The sun is a Directional Light: its position doesn't matter, only its rotation.
- Lighting window: Window > Rendering > Lighting > Environment: Skybox Material and Sun \
Source (set it to your directional light so the default skybox follows it).
- Rotating over time: transform.Rotate(Vector3.right, degreesPerSecond * Time.deltaTime), or \
set transform.rotation = Quaternion.Euler(angle, yaw, 0) from a time-of-day value.
- Dim the light's intensity at night (and lower ambient light) so nights get dark."""),
    "mood": ("fog post processing volume bloom colour grading atmosphere", """\
- Post-processing in URP: GameObject > Volume > Global Volume, New profile, then Add \
Override: Bloom, Color Adjustments, Tonemapping, Vignette...
- The camera must have Post Processing ticked (Camera > Rendering).
- Fog: Lighting window > Environment > Other Settings > Fog (colour, mode and density)."""),
    "interact": ("trigger collider ontriggerenter interact prompt interface", """\
- A trigger: a collider with Is Trigger ticked. OnTriggerEnter(Collider other) and \
OnTriggerExit fire when something enters or leaves it.
- At least one of the two needs a Rigidbody (a CharacterController also counts) for trigger \
messages to fire.
- 3D and 2D don't mix: OnTriggerEnter2D needs 2D colliders.
- An interface (e.g. IInteractable with an Interact() method) lets one "Press E" script work \
with doors, NPCs and items alike."""),
    "dialogue": ("dialogue npc talk text ui canvas textmeshpro scriptableobject", """\
- Text on screen: GameObject > UI (Canvas) > Text - TextMeshPro in Unity 6.3 (older versions \
call the menu UI); or right-click the Hierarchy. The first time, choose Import TMP Essentials. Unity adds \
a Canvas and an EventSystem.
- In code: using TMPro; and a TMP_Text field; set its .text.
- ScriptableObjects hold data as assets: a class deriving from ScriptableObject with \
[CreateAssetMenu(menuName = "Game/Dialogue")] above it, then Project window > Create > \
Game > Dialogue. Their lines are the player's own writing; keep story out of the code.
- Canvas Scaler > UI Scale Mode: Scale With Screen Size keeps UI right on any resolution."""),
    "quests": ("quest objective state event", """\
- A quest as a ScriptableObject (title, steps) plus a runtime state: an enum NotStarted, \
Active, Done.
- Events let scripts talk without knowing each other: a C# event (public event \
System.Action OnQuestChanged;) or a UnityEvent shown in the Inspector.
- Keep progress (which step) separate from the quest asset, so saving is easy later."""),
    "items": ("item inventory pickup list", """\
- An Item ScriptableObject (name, icon, description). The inventory: a List<Item> (using \
System.Collections.Generic;).
- A pickup: a trigger collider; on interact, add the item and Destroy(gameObject).
- Showing a list in UI: a Vertical Layout Group, instantiating a prefab row per item."""),
    "navmesh": ("navmesh npc walk path agent navigation waypoint", """\
- Pathfinding (classic, not generative AI). Install AI Navigation in the Package Manager.
- GameObject > AI > NavMesh Surface, then Bake in its Inspector (Unity 6 bakes there, not in \
the old Navigation window).
- The NPC gets a NavMeshAgent; agent.SetDestination(point) (using UnityEngine.AI;). Check \
!agent.pathPending && agent.remainingDistance < agent.stoppingDistance to know it arrived.
- Rebake after moving terrain or buildings."""),
    "animate": ("animation animator blend tree rig humanoid mixamo", """\
- A model's Rig tab (select the file in Project) > Animation Type: Humanoid lets animations \
be shared between characters.
- Window > Animation > Animator edits the state machine. Parameters (Float, Bool, Trigger) \
drive transitions; from code: animator.SetFloat("Speed", value).
- Blend tree: right-click in the Animator > Create State > From New Blend Tree; blends idle, \
walk and run by Speed.
- Untick Has Exit Time on transitions that should happen immediately."""),
    "sound": ("sound audio music footsteps mixer", """\
- An AudioSource plays a clip; Spatial Blend 1 makes it 3D (quieter with distance). Only ONE \
AudioListener in a scene (on the camera).
- audioSource.PlayOneShot(clip) for effects like footsteps.
- AudioMixer for volume groups (music, effects): Project window > Create > Audio Mixer (it \
may sit under an Audio submenu); expose a parameter to set volume from settings."""),
    "save": ("save load json file persistentdatapath", """\
- JsonUtility.ToJson / FromJson work on [System.Serializable] classes with public (or \
[SerializeField]) fields. They don't save Dictionaries or properties.
- Where: System.IO.Path.Combine(Application.persistentDataPath, "save.json"), written with \
File.WriteAllText (using System.IO;).
- Save data (position, items, quest states), never whole GameObjects."""),
    "menus": ("menu pause timescale playerprefs loadscene button", """\
- Load a scene: SceneManager.LoadScene("Name") (using UnityEngine.SceneManagement;). The scene \
must be in the scene list: File > Build Profiles > Scene List.
- Pause: Time.timeScale = 0 (Update still runs, but Time.deltaTime is 0; use \
Time.unscaledDeltaTime in menus). Set it back to 1 to resume.
- PlayerPrefs.SetFloat / GetFloat for small settings like volume and mouse speed.
- Buttons: UI > Button - TextMeshPro, then On Click () in its Inspector."""),
    "big": ("performance profiler lod occlusion additive streaming fps lag", """\
- Window > Analysis > Profiler shows what's slow; check the CPU and Rendering parts.
- LOD Group component: simpler models far away.
- Occlusion culling: mark objects Static (Occluder/Occludee), then Window > Rendering > \
Occlusion Culling > Bake.
- Big worlds: split them into scenes and load them with SceneManager.LoadSceneAsync(name, \
LoadSceneMode.Additive) when the player gets close; unload far ones."""),
    "steam": ("build steam steamworks release exe", """\
- File > Build Profiles > Windows > Build. Test the build itself, not just Play mode.
- Steam: a Steam Direct fee per game gets an App ID. Steamworks.NET or Facepunch.Steamworks are \
the common C# wrappers. A steam_appid.txt next to the exe lets you test before release.
- Steam's AI disclosure covers AI-made content shipped in the game or on its store page \
(art, sound, text). Tools that helped them learn don't count; as they make everything \
themselves, the answer is no. Point them to Steamworks' current wording."""),
    # C# and the code editors
    "csharp": ("c# csharp code script coding class method variable list loop coroutine event "
               "interface struct static property null error compile syntax", """\
C# in Unity, the efficient way:
- Naming: classes and methods PascalCase (PlayerMovement, TakeDamage), fields camelCase \
(moveSpeed); one MonoBehaviour per file, named like its class.
- Fields for the Inspector: [SerializeField] private float moveSpeed = 5f; (keeps it private \
but editable). [Header("Movement")], [Range(0, 10)], [Tooltip("...")] tidy the Inspector. \
[RequireComponent(typeof(CharacterController))] adds what the script needs. Properties \
({ get; set; }) aren't shown in the Inspector.
- Never "new" a MonoBehaviour: AddComponent<T>() or Instantiate(prefab). ScriptableObjects: \
ScriptableObject.CreateInstance<T>() or an asset. Plain C# classes: new as usual.
- Unity objects and null: if (thing == null) works (destroyed objects count as null); don't \
use ?. or ?? on Unity objects, they skip that check.
- Vector3 is a struct: transform.position.x = 5 is error CS1612. Copy, change, assign back: \
var p = transform.position; p.x = 5; transform.position = p;
- Rotation: Quaternion.Euler(x, y, z) or transform.Rotate; don't edit rotation.x directly. \
Smooth turning: Quaternion.RotateTowards / Slerp with a speed * Time.deltaTime.
- Collections: List<T> for growing lists, Dictionary<TKey, TValue> for lookups, arrays for \
fixed sizes (using System.Collections.Generic;). Avoid LINQ and string building in Update \
(they allocate every frame and cause stutter).
- Timing: Time.deltaTime in Update, Time.fixedDeltaTime in FixedUpdate. Delays: a coroutine \
(IEnumerator, yield return new WaitForSeconds(2f), started with StartCoroutine) or Unity \
6's async Awaitable. Cache WaitForSeconds if it's used every frame.
- Talking between scripts: a serialized reference, an interface (IDamageable), or a C# event \
(public event System.Action<int> HealthChanged; invoke with HealthChanged?.Invoke(hp);). \
Unsubscribe in OnDisable.
- Physics queries: Physics.Raycast(origin, direction, out RaycastHit hit, distance, layerMask) \
with a [SerializeField] LayerMask; read input in Update, apply forces in FixedUpdate.
- static: shared by all (a game-wide counter, a helper method); avoid static references to \
scene objects (they outlive the scene). Singletons only for true managers.
- enum for states (enum State { Idle, Walking, Talking }) with a switch statement.
- Common compile errors: CS1612 (struct, above), CS0120 (calling a non-static thing from a \
static method: you need an instance), CS0266/CS0029 (type mismatch: cast or use the right \
type, e.g. 5f for floats), CS0019 (operator on the wrong types), CS0117 (that class has no \
such member: a typo or an old API), CS0116 (code outside a method), CS1513 / CS1022 \
(missing or extra brace)."""),
    "visualstudio": ("visual studio intellisense external script editor debugger breakpoint attach "
                     "vs code rider", """\
Visual Studio with Unity (Visual Studio 2022):
- Needs the "Game development with Unity" workload (Visual Studio Installer > Modify) and, in \
Unity, Edit > Preferences > External Tools > External Script Editor set to Visual Studio. \
Double-click a script or a Console error to open it there.
- No IntelliSense (no suggestions, everything underlined)? In External Tools click \
Regenerate project files, check the Visual Studio Editor package is installed (Package \
Manager), then reopen the script from Unity.
- Keys: Ctrl+Space suggestions, F12 go to definition, Shift+F12 find all references, \
Ctrl+R then Ctrl+R rename everywhere, Ctrl+. quick fixes (add a missing using), Ctrl+K \
then Ctrl+D format the file, Ctrl+K then Ctrl+C / Ctrl+U comment / uncomment, Ctrl+S save \
(Unity recompiles when you switch back to it).
- Debugging: click in the left margin for a breakpoint, press the Attach to Unity button, \
press Play in Unity: it stops on that line and you can hover variables. Stop with Shift+F5.
- Errors show in Visual Studio's Error List and red underlines, but Unity's Console is the \
one that counts (it's what actually compiled).
- VS Code: needs the Unity extension (by Microsoft) and the Visual Studio Code Editor \
package; choose it under External Script Editor. Rider: choose it there too; Alt+Enter is \
its quick-fix key."""),
    # extra topics (no lesson of their own)
    "physics": ("rigidbody physics force collision addforce kinematic", """\
- Rigidbody: physics moves it. Move it in FixedUpdate with AddForce or \
rb.linearVelocity (Unity 6 name), not by setting transform.position.
- OnCollisionEnter(Collision c) for solid hits; OnTriggerEnter for triggers.
- Is Kinematic: code moves it, physics doesn't push it."""),
    "debug": ("debug breakpoint log bug broken", """\
- Debug.Log values to see what's happening; Debug.DrawRay shows directions in the Scene view.
- Visual Studio / Rider: Attach to Unity, set a breakpoint, press Play to pause on that line.
- "Not working" checklist: errors in the Console? Is the script on the object and enabled? \
Are the Inspector fields set? Is it the right object?"""),
}


def _words(text):
    return set(re.findall(r"[a-z0-9]+", (text or "").lower()))


def code_pages():
    """C# and the code editor, for when they're in Visual Studio, VS Code or Rider."""
    return "Unity handbook pages for coding:\n" + PAGES["csharp"][1] + "\n" + PAGES["visualstudio"][1]


def notes(task, lesson_id=None, most=3):
    """The handbook pages that fit this task: the current lesson's, then any whose topic words
    the task mentions. "" if none."""
    words = _words(task)
    chosen = [lesson_id] if lesson_id in PAGES else []
    for key, (topic, _) in PAGES.items():
        if key not in chosen and words & _words(topic):
            chosen.append(key)
    chosen = chosen[:most]
    if not chosen:
        return ""
    return "Unity handbook pages for this:\n" + "\n".join(PAGES[k][1] for k in chosen)
