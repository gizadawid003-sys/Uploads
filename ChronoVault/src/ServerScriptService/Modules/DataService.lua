--[[
	DataService — saves escapes, points, best times and unlocked rooms.
	ModuleScript: ServerScriptService > ChronoVault > Modules > DataService

	In Studio: publish the place, then Game Settings > Security >
	"Enable Studio Access to API Services" or nothing will save.
]]

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local Data = {}

local cache = {}
local names = {}
local ordered = {}

local store
local enabled = pcall(function()
	store = DataStoreService:GetDataStore(Config.DataStoreName)
end)
if not enabled then
	warn("[ChronoVault] DataStores unavailable - progress will not save this session.")
end

local function getOrdered(roomId)
	if not enabled then
		return nil
	end
	if ordered[roomId] == nil then
		local ok, ods = pcall(function()
			return DataStoreService:GetOrderedDataStore(Config.DataStoreName .. "_Best_" .. roomId)
		end)
		ordered[roomId] = ok and ods or false
	end
	return ordered[roomId] or nil
end

local function nameFor(userId)
	if not userId then
		return "???"
	end
	if names[userId] then
		return names[userId]
	end
	local ok, name = pcall(function()
		return Players:GetNameFromUserIdAsync(userId)
	end)
	names[userId] = ok and name or ("Player " .. userId)
	return names[userId]
end

function Data.formatTime(t)
	t = math.max(0, t or 0)
	local m = math.floor(t / 60)
	return string.format("%02d:%05.2f", m, t - m * 60)
end

function Data.load(player)
	local saved, loadFailed = nil, false
	if enabled then
		loadFailed = true
		for _ = 1, 3 do
			local ok, result = pcall(function()
				return store:GetAsync("p_" .. player.UserId)
			end)
			if ok then
				saved, loadFailed = result, false
				break
			end
			task.wait(1)
		end
	end
	if not player.Parent then
		return nil
	end

	local d = { Escapes = 0, Points = 0, Best = {}, Unlocked = 1 }
	if type(saved) == "table" then
		d.Escapes = tonumber(saved.Escapes) or 0
		d.Points = tonumber(saved.Points) or 0
		d.Unlocked = math.clamp(tonumber(saved.Unlocked) or 1, 1, #Config.Rooms)
		if type(saved.Best) == "table" then
			for k, v in pairs(saved.Best) do
				if type(v) == "number" then
					d.Best[k] = v
				end
			end
		end
	end
	-- Never overwrite a real save with defaults because a load failed.
	d.loadFailed = loadFailed
	cache[player] = d

	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	local escapes = Instance.new("IntValue")
	escapes.Name = "Escapes"
	escapes.Value = d.Escapes
	escapes.Parent = ls
	local points = Instance.new("IntValue")
	points.Name = "Points"
	points.Value = d.Points
	points.Parent = ls
	ls.Parent = player

	return d
end

function Data.get(player)
	return cache[player]
end

function Data.save(player)
	local d = cache[player]
	if not d or not enabled or d.loadFailed then
		return
	end
	local payload = { Escapes = d.Escapes, Points = d.Points, Best = d.Best, Unlocked = d.Unlocked }
	local ok, err = pcall(function()
		store:SetAsync("p_" .. player.UserId, payload)
	end)
	if not ok then
		warn("[ChronoVault] Save failed for " .. player.Name .. ": " .. tostring(err))
	end
end

function Data.release(player)
	Data.save(player)
	cache[player] = nil
end

function Data.saveAll()
	for player in pairs(cache) do
		Data.save(player)
	end
end

function Data.isUnlocked(player, index)
	if not Config.RequireProgression then
		return true
	end
	local d = cache[player]
	return d ~= nil and index <= d.Unlocked
end

function Data.profile(player)
	local d = cache[player]
	if not d then
		return nil
	end
	return { Unlocked = d.Unlocked, Best = d.Best, Require = Config.RequireProgression }
end

-- Returns best, isNewBest, unlockedNewRoom
function Data.recordEscape(player, roomId, index, seconds, points)
	local d = cache[player]
	if not d then
		return seconds, false, false
	end
	d.Escapes += 1
	d.Points += points

	local prev = d.Best[roomId]
	local newBest = prev == nil or seconds < prev
	if newBest then
		d.Best[roomId] = seconds
		local ods = getOrdered(roomId)
		if ods then
			local centis = math.floor(seconds * 100 + 0.5)
			task.spawn(function()
				pcall(function()
					ods:UpdateAsync("p_" .. player.UserId, function(old)
						if old == nil or centis < old then
							return centis
						end
						return nil
					end)
				end)
			end)
		end
	end

	local unlocked = false
	if index + 1 > d.Unlocked and index + 1 <= #Config.Rooms then
		d.Unlocked = index + 1
		unlocked = true
	end

	local ls = player:FindFirstChild("leaderstats")
	if ls then
		ls.Escapes.Value = d.Escapes
		ls.Points.Value = d.Points
	end

	task.spawn(Data.save, player)
	return d.Best[roomId], newBest, unlocked
end

-- Global top times for a room: { {name=, time=}, ... }
function Data.getTop(roomId, count)
	local ods = getOrdered(roomId)
	if not ods then
		return {}
	end
	local ok, pages = pcall(function()
		return ods:GetSortedAsync(true, count)
	end)
	if not ok or not pages then
		return {}
	end
	local list = {}
	for _, entry in ipairs(pages:GetCurrentPage()) do
		local userId = tonumber(string.match(entry.key, "%d+"))
		table.insert(list, { name = nameFor(userId), time = entry.value / 100 })
	end
	return list
end

return Data
