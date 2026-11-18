--[[
	CHRONO VAULT — server entry point
	Script: ServerScriptService > ChronoVault > Main

	Builds the whole map from code, runs the rooms, timers, hints, saving and leaderboards.
]]

print("[ChronoVault] 1/4 Server script started")

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Lighting = game:GetService("Lighting")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Modules = script.Parent:WaitForChild("Modules")
local Build = require(Modules:WaitForChild("Build"))
local Data = require(Modules:WaitForChild("DataService"))
local Lobby = require(Modules:WaitForChild("Lobby"))
local RoomModules = Modules:WaitForChild("Rooms")

local RED = Color3.fromRGB(255, 80, 60)
local GREEN = Color3.fromRGB(120, 255, 140)
local GREY = Color3.fromRGB(210, 210, 210)

--------------------------------------------------------------------------------
-- 1. Clean the default template + set the mood
--------------------------------------------------------------------------------
for _, name in ipairs({ "Baseplate", "SpawnLocation" }) do
	local obj = workspace:FindFirstChild(name)
	if obj and obj:IsA("BasePart") then
		obj:Destroy()
	end
end

Lighting.ClockTime = 20
Lighting.Brightness = 1.5
Lighting.Ambient = Color3.fromRGB(70, 62, 80)
Lighting.OutdoorAmbient = Color3.fromRGB(95, 85, 120)

local function ensureEffect(className, props)
	local obj = Lighting:FindFirstChildOfClass(className) or Instance.new(className)
	for k, v in pairs(props) do
		obj[k] = v
	end
	obj.Parent = Lighting
end
ensureEffect("Atmosphere", { Density = 0.3, Offset = 0.1, Color = Color3.fromRGB(150, 120, 170), Decay = Color3.fromRGB(60, 40, 80), Glare = 0.2, Haze = 1.4 })
ensureEffect("BloomEffect", { Intensity = 0.7, Size = 28, Threshold = 1.4 })
ensureEffect("ColorCorrectionEffect", { Contrast = 0.08, Saturation = 0.08, TintColor = Color3.fromRGB(255, 244, 232) })

--------------------------------------------------------------------------------
-- 2. Remotes
--------------------------------------------------------------------------------
local remotesFolder = Instance.new("Folder")
remotesFolder.Name = "Remotes"
local function remote(className, name)
	local r = Instance.new(className)
	r.Name = name
	r.Parent = remotesFolder
	return r
end
local R = {
	RoomState = remote("RemoteEvent", "RoomState"), -- S->C  HUD state
	Notify = remote("RemoteEvent", "Notify"), -- S->C  toast message
	Keypad = remote("RemoteEvent", "Keypad"), -- S->C  open/close keypad
	Finished = remote("RemoteEvent", "Finished"), -- S->C  escape results
	Profile = remote("RemoteEvent", "Profile"), -- S->C  unlocks + best times
	SubmitCode = remote("RemoteEvent", "SubmitCode"), -- C->S  keypad code
	LeaveRoom = remote("RemoteEvent", "LeaveRoom"), -- C->S  give up
	RequestHint = remote("RemoteFunction", "RequestHint"), -- C->S  returns hint text
}
remotesFolder.Parent = ReplicatedStorage

--------------------------------------------------------------------------------
-- 3. Map
--------------------------------------------------------------------------------
local root = Instance.new("Folder")
root.Name = "ChronoVault"
root.Parent = workspace

print("[ChronoVault] 2/4 Modules loaded, building lobby...")
local lobby = Lobby.build(root, Config)
print("[ChronoVault] 3/4 Lobby built, building rooms...")

local rooms = {} -- [roomId] = room
local sessions = {} -- [player] = session

local function now()
	return workspace:GetServerTimeNow()
end

local function notify(player, text, color, duration)
	R.Notify:FireClient(player, text, color, duration)
end

local function sendState(player)
	local s = sessions[player]
	if not s then
		return
	end
	local room = s.roomId and rooms[s.roomId]
	if room then
		R.RoomState:FireClient(player, {
			inRoom = true,
			id = room.info.Id,
			name = room.info.Name,
			difficulty = room.info.Difficulty,
			color = room.info.Color,
			start = s.startTime,
			penalty = s.penalty,
			deadline = room.deadline,
			solved = room.solved,
		})
	else
		R.RoomState:FireClient(player, { inRoom = false })
	end
end

local function broadcastState(room)
	for p in pairs(room.players) do
		sendState(p)
	end
end

local function sendProfile(player)
	local profile = Data.profile(player)
	if profile then
		R.Profile:FireClient(player, profile)
	end
end

local function leaveRoom(player, teleport)
	local s = sessions[player]
	if not s or not s.roomId then
		return
	end
	local room = rooms[s.roomId]
	room.players[player] = nil
	s.roomId = nil
	if teleport then
		local char = player.Character
		if char and char:FindFirstChild("HumanoidRootPart") then
			char:PivotTo(lobby.spawnCF + Vector3.new(math.random(-4, 4), 0, math.random(-4, 4)))
		end
	end
	R.Keypad:FireClient(player, nil)
	sendState(player)
end

local function resetRoom(room)
	room.impl.reset()
	room.shell.closeDoor()
	room.solved = false
	room.dirty = false
	room.deadline = nil
end

local function solveRoom(room)
	if room.solved then
		return
	end
	room.solved = true
	room.deadline = nil
	room.shell.openDoor()
	Build.sound(room.shell.door, Config.Sounds.Door, 0.8, 0.7)
	for p in pairs(room.players) do
		notify(p, "🔓 The exit door grinds open! Get to the green pad.", GREEN, 6)
	end
	broadcastState(room)
end

local function failRoom(room, reason)
	local list = {}
	for p in pairs(room.players) do
		table.insert(list, p)
	end
	for _, p in ipairs(list) do
		notify(p, reason, RED, 7)
		leaveRoom(p, true)
	end
	resetRoom(room)
end

local function addTime(room, seconds)
	if not room.deadline or room.solved then
		return
	end
	room.deadline += seconds
	if room.impl.onDeadline then
		room.impl.onDeadline(room.deadline)
	end
	broadcastState(room)
end

-- The toolkit every room module gets.
local function makeCtx(room)
	local info, model, center = room.info, room.model, room.center
	local ctx = { model = model, center = center, info = info, shell = room.shell, config = Config }

	function ctx.at(x, y, z)
		return center + Vector3.new(x, y, z)
	end

	function ctx.part(props)
		props.Parent = props.Parent or model
		return Build.part(props)
	end

	-- ProximityPrompt that only reacts to players who are actually in this room.
	function ctx.prompt(part, action, object, callback, opts)
		opts = opts or {}
		local pp = Instance.new("ProximityPrompt")
		pp.ActionText = action
		pp.ObjectText = object or ""
		pp.HoldDuration = opts.hold or 0
		pp.MaxActivationDistance = opts.distance or 9
		pp.RequiresLineOfSight = false
		pp.Parent = part
		pp.Triggered:Connect(function(player)
			if room.players[player] then
				callback(player)
			end
		end)
		return pp
	end

	function ctx.notify(text, color, duration)
		for p in pairs(room.players) do
			notify(p, text, color, duration)
		end
	end

	function ctx.notifyPlayer(player, text, color, duration)
		notify(player, text, color, duration)
	end

	function ctx.openKeypad(player, title, digits)
		R.Keypad:FireClient(player, { room = info.Id, title = title, digits = digits })
	end

	function ctx.closeKeypads()
		for p in pairs(room.players) do
			R.Keypad:FireClient(p, nil)
		end
	end

	function ctx.solve()
		solveRoom(room)
	end

	function ctx.isSolved()
		return room.solved
	end

	function ctx.addTime(seconds)
		addTime(room, seconds)
	end

	function ctx.sound(parent, key, speed, volume)
		Build.sound(parent, Config.Sounds[key], volume, speed)
	end

	return ctx
end

local function finishRoom(player, room)
	local s = sessions[player]
	local elapsed = now() - s.startTime + s.penalty
	elapsed = math.floor(elapsed * 100 + 0.5) / 100
	local penalty = s.penalty
	leaveRoom(player, true)

	local best, newBest, unlocked = Data.recordEscape(player, room.info.Id, room.index, elapsed, room.info.Points)
	R.Finished:FireClient(player, {
		name = room.info.Name,
		difficulty = room.info.Difficulty,
		color = room.info.Color,
		time = elapsed,
		best = best or elapsed,
		newBest = newBest,
		points = room.info.Points,
		penalty = penalty,
	})
	sendProfile(player)

	for _, other in ipairs(Players:GetPlayers()) do
		if other ~= player then
			notify(other, ("⏱ %s escaped %s in %s!"):format(player.DisplayName, room.info.Name, Data.formatTime(elapsed)), room.info.Color, 5)
		end
	end
	if unlocked then
		local nextInfo = Config.Rooms[room.index + 1]
		if nextInfo then
			notify(player, ("🔑 UNLOCKED: %s (%s)"):format(nextInfo.Name, nextInfo.Difficulty), nextInfo.Color, 8)
		end
	end
end

-- Each room is built inside pcall so one broken room can't stop the rest of the game.
for index, info in ipairs(Config.Rooms) do
	local ok, err = pcall(function()
		local module = require(RoomModules:WaitForChild(info.Id))
		local model = Instance.new("Model")
		model.Name = info.Id
		model.Parent = root

		local room = {
			info = info,
			index = index,
			model = model,
			center = Vector3.new((index - 2.5) * 170, 300, 0),
			players = {},
			solved = false,
			dirty = false,
			deadline = nil,
		}
		room.shell = Build.shell(model, room.center, module.Size, module.Theme)
		room.impl = module.build(makeCtx(room))
		room.impl.reset()
		rooms[info.Id] = room

		room.shell.exitPad.Touched:Connect(function(hit)
			local player = Players:GetPlayerFromCharacter(hit.Parent)
			local s = player and sessions[player]
			if s and s.roomId == info.Id and room.solved then
				finishRoom(player, room)
			end
		end)
	end)
	if ok then
		print("[ChronoVault]     room built: " .. info.Name)
	else
		warn("[ChronoVault] ROOM FAILED: " .. info.Name .. " -> " .. tostring(err))
	end
end

--------------------------------------------------------------------------------
-- 4. Entering rooms
--------------------------------------------------------------------------------
local function enterRoom(player, roomId)
	local s, room = sessions[player], rooms[roomId]
	print(("[ChronoVault] %s is trying to enter %s"):format(player.Name, roomId))
	if not s then
		warn("[ChronoVault] no session for " .. player.Name)
		return
	end
	if s.roomId then
		return
	end
	if not room then
		notify(player, "⚠ This room failed to build. Check Output for a ROOM FAILED message.", RED, 5)
		warn("[ChronoVault] room missing (failed to build): " .. tostring(roomId))
		return
	end
	if not Data.get(player) then
		notify(player, "Your save is still loading - try again in a second.", GREY, 3)
		return
	end
	if not Data.isUnlocked(player, room.index) then
		local prev = Config.Rooms[room.index - 1]
		notify(player, ("🔒 Locked. Escape %s first."):format(prev and prev.Name or "the previous room"), GREY, 3)
		return
	end
	if room.solved then
		notify(player, "Another team is walking out of this room. Give it a few seconds.", GREY, 3)
		return
	end
	local char = player.Character
	if not char or not char:FindFirstChild("HumanoidRootPart") then
		return
	end

	-- Make sure the room's floor has streamed in before we drop the player there.
	local spawnCF = room.shell.spawn
	if workspace.StreamingEnabled then
		pcall(function()
			player:RequestStreamAroundAsync(spawnCF.Position, 5)
		end)
	end
	if s.roomId or not player.Parent or room.solved then
		return
	end

	if room.dirty and next(room.players) == nil then
		resetRoom(room)
	end

	s.roomId = roomId
	s.startTime = now()
	s.penalty = 0
	s.hintStage = nil
	s.hintIdx = 0
	s.lastHint = -math.huge
	room.players[player] = true
	room.dirty = true

	char:PivotTo(spawnCF + Vector3.new(math.random(-4, 4), 0, math.random(0, 3)))

	if room.info.TimeLimit and not room.deadline then
		room.deadline = now() + room.info.TimeLimit
		if room.impl.onDeadline then
			room.impl.onDeadline(room.deadline)
		end
	end

	notify(player, ("%s  ·  %s"):format(room.info.Name, room.info.Difficulty), room.info.Color, 4)
	if room.impl.onEnter then
		room.impl.onEnter(player)
	end
	broadcastState(room)
end

local function tryEnter(player, roomId)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local s = sessions[player]
	if not hum or hum.Health <= 0 or not s or s.roomId then
		return
	end
	if s.portalCooldown and os.clock() - s.portalCooldown < 2 then
		return
	end
	s.portalCooldown = os.clock()
	enterRoom(player, roomId)
end

for roomId, portal in pairs(lobby.portals) do
	-- Way 1: walk into the portal
	portal.Touched:Connect(function(hit)
		local player = Players:GetPlayerFromCharacter(hit.Parent)
		if player then
			tryEnter(player, roomId)
		end
	end)

	-- Way 2: press E at the portal (backup, and easier on mobile)
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Enter"
	prompt.ObjectText = portal.Name
	prompt.MaxActivationDistance = 12
	prompt.RequiresLineOfSight = false
	prompt.Parent = portal
	prompt.Triggered:Connect(function(player)
		tryEnter(player, roomId)
	end)
end

--------------------------------------------------------------------------------
-- 5. Remotes from the client
--------------------------------------------------------------------------------
R.SubmitCode.OnServerEvent:Connect(function(player, roomId, code)
	if typeof(roomId) ~= "string" or typeof(code) ~= "string" or #code > 8 then
		return
	end
	local s = sessions[player]
	if not s or s.roomId ~= roomId then
		return
	end
	local t = os.clock()
	if s.lastCode and t - s.lastCode < 0.75 then
		return
	end
	s.lastCode = t
	local room = rooms[roomId]
	if room and room.impl.onCode then
		room.impl.onCode(player, code)
	end
end)

R.LeaveRoom.OnServerEvent:Connect(function(player)
	local s = sessions[player]
	if s and s.roomId then
		leaveRoom(player, true)
		notify(player, "You slipped back through time to the plaza.", GREY, 3)
	end
end)

R.RequestHint.OnServerInvoke = function(player)
	local s = sessions[player]
	if not s or not s.roomId then
		return "Hints only work inside a room."
	end
	local t = os.clock()
	local wait = Config.HintCooldown - (t - s.lastHint)
	if wait > 0 then
		return ("Your hint is recharging... %ds"):format(math.ceil(wait))
	end
	local room = rooms[s.roomId]
	local stage = room.impl.getStage()
	local list = room.impl.hints[stage]
	if not list then
		return "The door is open - get to the green pad!"
	end
	if s.hintStage ~= stage then
		s.hintStage = stage
		s.hintIdx = 0
	end
	if s.hintIdx >= #list then
		return "No more hints for this step. Last one: " .. list[#list]
	end
	s.hintIdx += 1
	s.lastHint = t
	s.penalty += Config.HintPenalty
	sendState(player)
	return ("%s  (+%ds)"):format(list[s.hintIdx], Config.HintPenalty)
end

--------------------------------------------------------------------------------
-- 6. Players
--------------------------------------------------------------------------------
local function hookCharacter(player, char)
	local hum = char:WaitForChild("Humanoid", 10)
	if not hum then
		return
	end
	hum.Died:Connect(function()
		local s = sessions[player]
		if s and s.roomId then
			leaveRoom(player, false)
			notify(player, "☠ You were lost to time. Try the room again!", RED, 5)
		end
	end)
end

local function onPlayerAdded(player)
	if sessions[player] then
		return
	end
	sessions[player] = { roomId = nil, penalty = 0, lastHint = -math.huge }
	player.CharacterAdded:Connect(function(char)
		hookCharacter(player, char)
	end)
	if player.Character then
		task.spawn(hookCharacter, player, player.Character)
	end
	Data.load(player)
	sendProfile(player)
	sendState(player)
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, p in ipairs(Players:GetPlayers()) do
	task.spawn(onPlayerAdded, p)
end

Players.PlayerRemoving:Connect(function(player)
	leaveRoom(player, false)
	Data.release(player)
	sessions[player] = nil
end)

game:BindToClose(function()
	Data.saveAll()
end)

--------------------------------------------------------------------------------
-- 7. Loops: deadlines, auto-reset, autosave, Hall of Time board
--------------------------------------------------------------------------------
task.spawn(function()
	while true do
		task.wait(1)
		local t = now()
		for _, room in pairs(rooms) do
			if room.deadline and not room.solved and t >= room.deadline then
				failRoom(room, "⌛ TIME'S UP. The molten brass swallowed the room...")
			elseif room.dirty and next(room.players) == nil then
				resetRoom(room)
			end
		end
	end
end)

task.spawn(function()
	while true do
		task.wait(120)
		Data.saveAll()
	end
end)

task.spawn(function()
	while true do
		local lines = { "<b>HALL OF TIME</b>  <i>(fastest escapes)</i>", "" }
		for _, info in ipairs(Config.Rooms) do
			table.insert(lines, ('<font color="#%s"><b>%s</b> · %s</font>'):format(info.Color:ToHex(), info.Difficulty, info.Name))
			local top = Data.getTop(info.Id, 3)
			if #top == 0 then
				table.insert(lines, "   No records yet. Be the first.")
			end
			for rank, entry in ipairs(top) do
				table.insert(lines, ("   %d. %s - %s"):format(rank, entry.name, Data.formatTime(entry.time)))
			end
			table.insert(lines, "")
		end
		lobby.setBoard(table.concat(lines, "\n"))
		task.wait(90)
	end
end)

local built = 0
for _ in pairs(rooms) do
	built += 1
end
print(("[ChronoVault] 4/4 Map built. %d/%d rooms ready. Walk into a portal!"):format(built, #Config.Rooms))
