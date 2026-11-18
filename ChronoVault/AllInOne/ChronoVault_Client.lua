--[[
	CHRONO VAULT - CLIENT (auto-generated). Paste into ONE LocalScript in
	StarterPlayer > StarterPlayerScripts.
]]

--[[
	CHRONO VAULT — client UI
	LocalScript: StarterPlayer > StarterPlayerScripts > ClientMain

	HUD + timer, notifications, hint/leave buttons, keypad, escape results,
	intro screen, and per-player portal status (locked / best time).
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local player = Players.LocalPlayer
local Config = (function()
--[[
	CHRONO VAULT — shared configuration
	ModuleScript: ReplicatedStorage > Shared > Config

	Tweak difficulty, penalties and sounds here. Both server and client read this.
]]

local Config = {}

Config.GameName = "CHRONO VAULT"
Config.Tagline = "Fix time. Escape the Clockmaker."

-- If true, a player must escape room N before room N+1 unlocks (saved).
Config.RequireProgression = true

-- Hints: seconds between hints, and seconds added to your final time per hint.
Config.HintCooldown = 25
Config.HintPenalty = 15

-- Nightmare room penalties (seconds taken off the countdown).
Config.WrongChimePenalty = 20
Config.WrongFinalCodePenalty = 10
Config.PendulumDamage = 50

-- Change the version suffix to wipe everyone's progress.
Config.DataStoreName = "ChronoVault_v1"

Config.Rooms = {
	{
		Id = "Study",
		Name = "The Ticking Study",
		Difficulty = "EASY",
		Color = Color3.fromRGB(90, 215, 120),
		Points = 1,
		Blurb = "Three brass hearts are missing from the clock.",
	},
	{
		Id = "Greenhouse",
		Name = "The Frozen Greenhouse",
		Difficulty = "MEDIUM",
		Color = Color3.fromRGB(85, 185, 255),
		Points = 2,
		Blurb = "Count the blooms the frost forgot.",
	},
	{
		Id = "Observatory",
		Name = "The Mirror Observatory",
		Difficulty = "HARD",
		Color = Color3.fromRGB(185, 95, 255),
		Points = 3,
		Blurb = "Align the heavens. Then bend the light.",
	},
	{
		Id = "Heart",
		Name = "The Clockmaker's Heart",
		Difficulty = "NIGHTMARE",
		Color = Color3.fromRGB(255, 75, 55),
		Points = 5,
		TimeLimit = 300, -- seconds before the molten brass takes the room
		Blurb = "5 minutes. Then the brass rises.",
	},
}

-- Built-in Roblox client sounds (always available). Swap in your own
-- "rbxassetid://..." IDs from the Creator Store if you want better audio.
Config.Sounds = {
	Click = "rbxasset://sounds/clickfast.wav",
	Chime = "rbxasset://sounds/electronicpingshort.wav",
	Success = "rbxasset://sounds/electronicpingshort.wav",
	Door = "rbxasset://sounds/button.wav",
	Wrong = "rbxasset://sounds/button.wav",
}

return Config

end)()
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local WHITE = Color3.new(1, 1, 1)
local GOLD = Color3.fromRGB(240, 195, 90)
local PANEL = Color3.fromRGB(16, 13, 22)
local RED = Color3.fromRGB(255, 80, 60)

local function new(className, props, parent)
	local inst = Instance.new(className)
	for k, v in pairs(props or {}) do
		inst[k] = v
	end
	inst.Parent = parent
	return inst
end

local function corner(parent, radius)
	new("UICorner", { CornerRadius = UDim.new(0, radius or 10) }, parent)
end

local function stroke(parent, color, thickness)
	return new("UIStroke", { Color = color or WHITE, Thickness = thickness or 2, ApplyStrokeMode = Enum.ApplyStrokeMode.Border }, parent)
end

local function fmt(t)
	t = math.max(0, t or 0)
	local m = math.floor(t / 60)
	return string.format("%02d:%05.2f", m, t - m * 60)
end

local gui = new("ScreenGui", { Name = "ChronoVaultUI", ResetOnSpawn = false, ZIndexBehavior = Enum.ZIndexBehavior.Sibling }, player:WaitForChild("PlayerGui"))

--------------------------------------------------------------------------------
-- HUD
--------------------------------------------------------------------------------
local hud = new("Frame", {
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.new(0.5, 0, 0, 8),
	Size = UDim2.fromOffset(380, 88),
	BackgroundColor3 = PANEL,
	BackgroundTransparency = 0.2,
	Visible = false,
}, gui)
corner(hud, 12)
local hudStroke = stroke(hud, WHITE, 2)
local hudTitle = new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 6), Size = UDim2.new(1, 0, 0, 24), Font = Enum.Font.Antique, TextScaled = true, TextColor3 = WHITE, Text = "" }, hud)
local hudSub = new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 31), Size = UDim2.new(1, 0, 0, 16), Font = Enum.Font.GothamMedium, TextScaled = true, TextColor3 = WHITE, Text = "" }, hud)
local hudTimer = new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 50), Size = UDim2.new(1, 0, 0, 32), Font = Enum.Font.RobotoMono, TextScaled = true, TextColor3 = WHITE, Text = "00:00.00" }, hud)

local deadlineLabel = new("TextLabel", {
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.new(0.5, 0, 0, 102),
	Size = UDim2.fromOffset(420, 34),
	BackgroundColor3 = Color3.fromRGB(60, 10, 5),
	BackgroundTransparency = 0.25,
	Font = Enum.Font.GothamBlack,
	TextScaled = true,
	TextColor3 = RED,
	Visible = false,
	Text = "",
}, gui)
corner(deadlineLabel, 8)
new("UIPadding", { PaddingTop = UDim.new(0, 4), PaddingBottom = UDim.new(0, 4) }, deadlineLabel)

--------------------------------------------------------------------------------
-- Buttons (middle-right so they don't clash with the mobile jump button)
--------------------------------------------------------------------------------
local buttons = new("Frame", { AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -16, 0.5, 0), Size = UDim2.fromOffset(150, 110), BackgroundTransparency = 1, Visible = false }, gui)
new("UIListLayout", { Padding = UDim.new(0, 8), HorizontalAlignment = Enum.HorizontalAlignment.Right, VerticalAlignment = Enum.VerticalAlignment.Center }, buttons)
local function makeButton(text, color, parent)
	local b = new("TextButton", { Size = UDim2.fromOffset(150, 46), BackgroundColor3 = color, Text = text, Font = Enum.Font.GothamBold, TextScaled = true, TextColor3 = WHITE, AutoButtonColor = true }, parent)
	corner(b, 10)
	new("UIPadding", { PaddingTop = UDim.new(0, 8), PaddingBottom = UDim.new(0, 8), PaddingLeft = UDim.new(0, 8), PaddingRight = UDim.new(0, 8) }, b)
	return b
end
local hintButton = makeButton("💡 Hint (H)", Color3.fromRGB(190, 140, 40), buttons)
local leaveButton = makeButton("🚪 Leave", Color3.fromRGB(140, 40, 50), buttons)

--------------------------------------------------------------------------------
-- Toasts
--------------------------------------------------------------------------------
local toastHolder = new("Frame", { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 146), Size = UDim2.new(0.6, 0, 0, 400), BackgroundTransparency = 1 }, gui)
new("UIListLayout", { Padding = UDim.new(0, 6), HorizontalAlignment = Enum.HorizontalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder }, toastHolder)
new("UISizeConstraint", { MaxSize = Vector2.new(620, 400) }, toastHolder)
local toastCount = 0

local function toast(text, color, duration)
	toastCount += 1
	color = color or WHITE
	local label = new("TextLabel", {
		Size = UDim2.new(1, 0, 0, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundColor3 = Color3.fromRGB(12, 10, 16),
		BackgroundTransparency = 0.15,
		Text = text,
		TextWrapped = true,
		Font = Enum.Font.GothamMedium,
		TextSize = 18,
		TextColor3 = color,
		LayoutOrder = toastCount,
	}, toastHolder)
	corner(label, 8)
	new("UIPadding", { PaddingTop = UDim.new(0, 8), PaddingBottom = UDim.new(0, 8), PaddingLeft = UDim.new(0, 12), PaddingRight = UDim.new(0, 12) }, label)
	local s = stroke(label, color, 1.5)

	local list = {}
	for _, child in ipairs(toastHolder:GetChildren()) do
		if child:IsA("TextLabel") then
			table.insert(list, child)
		end
	end
	if #list > 4 then
		table.sort(list, function(a, b)
			return a.LayoutOrder < b.LayoutOrder
		end)
		list[1]:Destroy()
	end

	task.delay(duration or 4, function()
		if label.Parent then
			TweenService:Create(label, TweenInfo.new(0.4), { TextTransparency = 1, BackgroundTransparency = 1 }):Play()
			TweenService:Create(s, TweenInfo.new(0.4), { Transparency = 1 }):Play()
			task.wait(0.45)
			label:Destroy()
		end
	end)
end

--------------------------------------------------------------------------------
-- Keypad
--------------------------------------------------------------------------------
local keypad = new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(280, 400), BackgroundColor3 = Color3.fromRGB(22, 18, 28), Visible = false }, gui)
corner(keypad, 14)
stroke(keypad, GOLD, 2)
local kpTitle = new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(16, 10), Size = UDim2.new(1, -60, 0, 32), Font = Enum.Font.Antique, TextScaled = true, TextColor3 = GOLD, Text = "LOCK", TextXAlignment = Enum.TextXAlignment.Left }, keypad)
local kpClose = new("TextButton", { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -10, 0, 10), Size = UDim2.fromOffset(32, 32), BackgroundColor3 = Color3.fromRGB(120, 35, 40), Text = "X", Font = Enum.Font.GothamBold, TextScaled = true, TextColor3 = WHITE }, keypad)
corner(kpClose, 8)
local kpDisplay = new("TextLabel", { Position = UDim2.fromOffset(16, 52), Size = UDim2.new(1, -32, 0, 56), BackgroundColor3 = Color3.fromRGB(8, 6, 10), Font = Enum.Font.RobotoMono, TextScaled = true, TextColor3 = Color3.fromRGB(120, 255, 160), Text = "_ _ _ _" }, keypad)
corner(kpDisplay, 8)
new("UIPadding", { PaddingTop = UDim.new(0, 8), PaddingBottom = UDim.new(0, 8) }, kpDisplay)
local kpGrid = new("Frame", { Position = UDim2.fromOffset(18, 122), Size = UDim2.new(1, -36, 0, 264), BackgroundTransparency = 1 }, keypad)
new("UIGridLayout", { CellSize = UDim2.fromOffset(76, 58), CellPadding = UDim2.fromOffset(8, 8), SortOrder = Enum.SortOrder.LayoutOrder }, kpGrid)

local kp = { room = nil, digits = 4, entry = "" }

local function refreshDisplay()
	local chars = {}
	for i = 1, kp.digits do
		chars[i] = kp.entry:sub(i, i) ~= "" and kp.entry:sub(i, i) or "_"
	end
	kpDisplay.Text = table.concat(chars, " ")
end

local function closeKeypad()
	keypad.Visible = false
	kp.room = nil
end

local function pressKey(k)
	if not keypad.Visible then
		return
	end
	if k == "CLR" then
		kp.entry = ""
	elseif k == "OK" then
		if #kp.entry == kp.digits and kp.room then
			Remotes.SubmitCode:FireServer(kp.room, kp.entry)
			kp.entry = ""
		end
	elseif k == "DEL" then
		kp.entry = kp.entry:sub(1, -2)
	elseif #kp.entry < kp.digits then
		kp.entry ..= k
	end
	refreshDisplay()
end

for i, k in ipairs({ "1", "2", "3", "4", "5", "6", "7", "8", "9", "CLR", "0", "OK" }) do
	local color = Color3.fromRGB(50, 44, 60)
	if k == "OK" then
		color = Color3.fromRGB(40, 140, 70)
	elseif k == "CLR" then
		color = Color3.fromRGB(130, 50, 50)
	end
	local b = new("TextButton", { LayoutOrder = i, BackgroundColor3 = color, Text = k, Font = Enum.Font.GothamBold, TextScaled = true, TextColor3 = WHITE }, kpGrid)
	corner(b, 8)
	new("UIPadding", { PaddingTop = UDim.new(0, 12), PaddingBottom = UDim.new(0, 12) }, b)
	b.Activated:Connect(function()
		pressKey(k)
	end)
end
kpClose.Activated:Connect(closeKeypad)

local KEY_DIGITS = {
	[Enum.KeyCode.Zero] = "0", [Enum.KeyCode.One] = "1", [Enum.KeyCode.Two] = "2", [Enum.KeyCode.Three] = "3",
	[Enum.KeyCode.Four] = "4", [Enum.KeyCode.Five] = "5", [Enum.KeyCode.Six] = "6", [Enum.KeyCode.Seven] = "7",
	[Enum.KeyCode.Eight] = "8", [Enum.KeyCode.Nine] = "9",
	[Enum.KeyCode.KeypadZero] = "0", [Enum.KeyCode.KeypadOne] = "1", [Enum.KeyCode.KeypadTwo] = "2",
	[Enum.KeyCode.KeypadThree] = "3", [Enum.KeyCode.KeypadFour] = "4", [Enum.KeyCode.KeypadFive] = "5",
	[Enum.KeyCode.KeypadSix] = "6", [Enum.KeyCode.KeypadSeven] = "7", [Enum.KeyCode.KeypadEight] = "8",
	[Enum.KeyCode.KeypadNine] = "9",
}

--------------------------------------------------------------------------------
-- Escape results
--------------------------------------------------------------------------------
local results = new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.45), Size = UDim2.fromOffset(440, 270), BackgroundColor3 = PANEL, Visible = false }, gui)
corner(results, 16)
local resultsStroke = stroke(results, GOLD, 3)
local resultsScale = new("UIScale", { Scale = 1 }, results)
local rTitle = new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 14), Size = UDim2.new(1, 0, 0, 52), Font = Enum.Font.Antique, TextScaled = true, TextColor3 = GOLD, Text = "ESCAPED!" }, results)
local rRoom = new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 70), Size = UDim2.new(1, 0, 0, 26), Font = Enum.Font.GothamMedium, TextScaled = true, TextColor3 = WHITE, Text = "" }, results)
local rTime = new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 104), Size = UDim2.new(1, 0, 0, 48), Font = Enum.Font.RobotoMono, TextScaled = true, TextColor3 = WHITE, Text = "" }, results)
local rBest = new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 156), Size = UDim2.new(1, 0, 0, 22), Font = Enum.Font.GothamMedium, TextScaled = true, TextColor3 = Color3.fromRGB(200, 200, 200), Text = "", RichText = true }, results)
local rContinue = new("TextButton", { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 200), Size = UDim2.fromOffset(180, 46), BackgroundColor3 = Color3.fromRGB(40, 140, 70), Text = "Continue", Font = Enum.Font.GothamBold, TextScaled = true, TextColor3 = WHITE }, results)
corner(rContinue, 10)
new("UIPadding", { PaddingTop = UDim.new(0, 10), PaddingBottom = UDim.new(0, 10) }, rContinue)
rContinue.Activated:Connect(function()
	results.Visible = false
end)

--------------------------------------------------------------------------------
-- Intro screen
--------------------------------------------------------------------------------
local intro = new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.fromRGB(6, 4, 10), BackgroundTransparency = 0.05, ZIndex = 10 }, gui)
new("TextLabel", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.3), Size = UDim2.new(0.8, 0, 0.14, 0), BackgroundTransparency = 1, Font = Enum.Font.Antique, TextScaled = true, TextColor3 = GOLD, Text = Config.GameName, ZIndex = 11 }, intro)
new("TextLabel", {
	AnchorPoint = Vector2.new(0.5, 0.5),
	Position = UDim2.fromScale(0.5, 0.52),
	Size = UDim2.new(0.7, 0, 0.22, 0),
	BackgroundTransparency = 1,
	Font = Enum.Font.Garamond,
	TextScaled = true,
	TextWrapped = true,
	TextColor3 = Color3.fromRGB(225, 215, 195),
	Text = "The Clockmaker is dead. His vault has shattered, and every room is frozen in its own broken moment.\n\nFix time. Find the way out. Don't let the brass rise.",
	ZIndex = 11,
}, intro)
local beginButton = new("TextButton", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.75), Size = UDim2.fromOffset(220, 56), BackgroundColor3 = Color3.fromRGB(150, 110, 40), Text = "ENTER THE VAULT", Font = Enum.Font.GothamBlack, TextScaled = true, TextColor3 = WHITE, ZIndex = 11 }, intro)
corner(beginButton, 12)
new("UIPadding", { PaddingTop = UDim.new(0, 12), PaddingBottom = UDim.new(0, 12), PaddingLeft = UDim.new(0, 12), PaddingRight = UDim.new(0, 12) }, beginButton)
beginButton.Activated:Connect(function()
	TweenService:Create(intro, TweenInfo.new(0.6), { BackgroundTransparency = 1 }):Play()
	for _, child in ipairs(intro:GetChildren()) do
		if child:IsA("TextLabel") or child:IsA("TextButton") then
			TweenService:Create(child, TweenInfo.new(0.6), { TextTransparency = 1, BackgroundTransparency = 1 }):Play()
		end
	end
	task.wait(0.65)
	intro:Destroy()
end)

--------------------------------------------------------------------------------
-- State + remotes
--------------------------------------------------------------------------------
local state = { inRoom = false }

Remotes.RoomState.OnClientEvent:Connect(function(newState)
	state = newState or { inRoom = false }
	hud.Visible = state.inRoom
	buttons.Visible = state.inRoom
	if state.inRoom then
		hudTitle.Text = state.name
		hudStroke.Color = state.color
		hudSub.TextColor3 = state.color
		hudSub.Text = state.difficulty .. ((state.penalty or 0) > 0 and ("  ·  hint penalty +%ds"):format(state.penalty) or "")
	else
		closeKeypad()
		deadlineLabel.Visible = false
	end
end)

Remotes.Notify.OnClientEvent:Connect(function(text, color, duration)
	toast(text, color, duration)
end)

Remotes.Keypad.OnClientEvent:Connect(function(data)
	if not data then
		closeKeypad()
		return
	end
	kp.room = data.room
	kp.digits = data.digits or 4
	kp.entry = ""
	kpTitle.Text = data.title or "LOCK"
	refreshDisplay()
	keypad.Visible = true
end)

Remotes.Finished.OnClientEvent:Connect(function(data)
	rTitle.Text = data.newBest and "NEW RECORD!" or "ESCAPED!"
	rRoom.Text = ("%s  ·  %s  ·  +%d pts"):format(data.name, data.difficulty, data.points)
	rRoom.TextColor3 = data.color
	rTime.Text = fmt(data.time)
	resultsStroke.Color = data.color
	local extra = (data.penalty or 0) > 0 and (" (incl. +%ds hints)"):format(data.penalty) or ""
	rBest.Text = ("Personal best: <b>%s</b>%s"):format(fmt(data.best), extra)
	results.Visible = true
	resultsScale.Scale = 0.6
	TweenService:Create(resultsScale, TweenInfo.new(0.35, Enum.EasingStyle.Back), { Scale = 1 }):Play()
end)

-- Portal labels are edited locally, so each player sees their own status.
Remotes.Profile.OnClientEvent:Connect(function(profile)
	task.spawn(function()
		local root = workspace:WaitForChild("ChronoVault", 30)
		local lobby = root and root:WaitForChild("Lobby", 30)
		local portals = lobby and lobby:WaitForChild("Portals", 30)
		if not portals then
			return
		end
		for index, info in ipairs(Config.Rooms) do
			local portal = portals:WaitForChild(info.Id, 10)
			local bb = portal and portal:FindFirstChild("Info")
			local status = bb and bb:FindFirstChild("Status")
			if status then
				local locked = profile.Require and index > profile.Unlocked
				local best = profile.Best and profile.Best[info.Id]
				if locked then
					status.Text = "🔒 Escape the previous room to unlock"
					status.TextColor3 = Color3.fromRGB(170, 170, 170)
					portal.Transparency = 0.7
				else
					status.Text = best and ("⏱ Your best: " .. fmt(best)) or "Not escaped yet"
					status.TextColor3 = best and Color3.fromRGB(140, 255, 160) or WHITE
					portal.Transparency = 0
				end
			end
		end
	end)
end)

local hintBusy = false
local function requestHint()
	if not state.inRoom or hintBusy then
		return
	end
	hintBusy = true
	local ok, result = pcall(function()
		return Remotes.RequestHint:InvokeServer()
	end)
	hintBusy = false
	toast(ok and result or "Couldn't get a hint right now.", GOLD, 10)
end
hintButton.Activated:Connect(requestHint)

local leaveArmed = false
leaveButton.Activated:Connect(function()
	if not leaveArmed then
		leaveArmed = true
		leaveButton.Text = "Sure? Click again"
		task.delay(3, function()
			leaveArmed = false
			leaveButton.Text = "🚪 Leave"
		end)
		return
	end
	leaveArmed = false
	leaveButton.Text = "🚪 Leave"
	Remotes.LeaveRoom:FireServer()
end)

UserInputService.InputBegan:Connect(function(input, processed)
	if keypad.Visible then
		local digit = KEY_DIGITS[input.KeyCode]
		if digit then
			pressKey(digit)
			return
		elseif input.KeyCode == Enum.KeyCode.Backspace then
			pressKey("DEL")
			return
		elseif input.KeyCode == Enum.KeyCode.Return or input.KeyCode == Enum.KeyCode.KeypadEnter then
			pressKey("OK")
			return
		end
	end
	if processed then
		return
	end
	if input.KeyCode == Enum.KeyCode.H then
		requestHint()
	end
end)

--------------------------------------------------------------------------------
-- Timer
--------------------------------------------------------------------------------
RunService.RenderStepped:Connect(function()
	if not state.inRoom then
		return
	end
	local now = workspace:GetServerTimeNow()
	hudTimer.Text = fmt(now - state.start + (state.penalty or 0))
	if state.deadline and not state.solved then
		local remaining = math.max(0, state.deadline - now)
		deadlineLabel.Visible = true
		deadlineLabel.Text = "⏳ " .. fmt(remaining) .. "  UNTIL THE BRASS RISES"
		if remaining < 30 and math.floor(now * 4) % 2 == 0 then
			deadlineLabel.TextColor3 = WHITE
		else
			deadlineLabel.TextColor3 = RED
		end
	else
		deadlineLabel.Visible = false
	end
end)
